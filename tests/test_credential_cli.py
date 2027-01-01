"""No real OS credentials, terminal input or provider calls in these tests."""
import contextlib
import getpass
import io
import sys
import types
import unittest
import warnings
from pathlib import Path
from unittest.mock import patch

from credential_store import CredentialStore, SERVICE, ACCOUNT, secure_backend
import credential_cli
import studio
from test_deepseek import FakeVault, KEY


class LocalCredentialTests(unittest.TestCase):
    def setUp(self):
        self.vault = FakeVault()
        self.store = CredentialStore(lambda: self.vault)
        self.output = io.StringIO()
        self.stack = contextlib.ExitStack()
        self.addCleanup(self.stack.close)
        for stream in ('stdin', 'stderr'):
            self.stack.enter_context(patch.object(getattr(sys, stream), 'isatty', return_value=True))
        self.stack.enter_context(contextlib.redirect_stdout(self.output))

    def test_configure_once_and_reuse_with_new_store(self):
        with patch('credential_cli.getpass.getpass', return_value=KEY):
            self.assertEqual(credential_cli.configure(self.store), 0)
        replacement = CredentialStore(lambda: self.vault)
        self.assertEqual(credential_cli.status(replacement), 0)
        self.assertTrue(replacement.status()['configured'])
        self.assertIn((SERVICE, ACCOUNT), self.vault.data)
        self.assertNotIn(KEY, self.output.getvalue())
        with patch('credential_cli.getpass.getpass', return_value=''):
            self.assertEqual(credential_cli.configure(replacement), 0)
        self.assertEqual(replacement.read()[0][0], KEY)
        replacement.save(None, 'deepseek-v4-pro')
        self.assertEqual(replacement.read()[0], (KEY, 'deepseek-v4-pro'))

    def test_no_echo_fallback(self):
        def fallback_warning(*args):
            warnings.warn('mock echo warning', getpass.GetPassWarning)
            return KEY
        with patch('credential_cli.getpass.getpass', side_effect=fallback_warning):
            self.assertEqual(credential_cli.configure(self.store), 1)
        self.assertFalse(self.store.status()['configured'])

    def test_noninteractive_rejected(self):
        with patch.object(sys.stdin, 'isatty', return_value=False), patch('credential_cli.getpass.getpass') as read:
            self.assertEqual(credential_cli.configure(self.store), 1)
            read.assert_not_called()

    def test_unavailable_or_locked_vault_does_not_prompt(self):
        with patch('credential_cli.getpass.getpass') as read:
            self.assertEqual(credential_cli.configure(CredentialStore(lambda: None)), 1)
            with patch.object(self.vault, 'get_password', side_effect=RuntimeError(KEY)):
                self.assertEqual(credential_cli.configure(self.store), 1)
            read.assert_not_called()
        self.assertNotIn(KEY, self.output.getvalue())

    def test_failed_or_invalid_save_does_not_echo(self):
        with patch('credential_cli.getpass.getpass', return_value=KEY), patch.object(self.vault, 'set_password', side_effect=RuntimeError(KEY)):
            self.assertEqual(credential_cli.configure(self.store), 1)
        with patch('credential_cli.getpass.getpass', return_value=KEY + ' invalid'):
            self.assertEqual(credential_cli.configure(self.store), 1)
        self.assertNotIn(KEY, self.output.getvalue())
        self.assertFalse(self.store.status()['configured'])

    def test_windows_uses_native_persistent_vault(self):
        class NativeVault(FakeVault):
            priority = 5
        modules = {name: types.ModuleType(name) for name in ('keyring', 'keyring.backends', 'keyring.backends.Windows')}
        modules['keyring.backends.Windows'].WinVaultKeyring = NativeVault
        with patch('credential_store.sys.platform', 'win32'), patch.dict(sys.modules, modules):
            backend = secure_backend()
            self.assertIsInstance(backend, NativeVault)
            self.assertEqual(backend.persist, 'local machine')

    def test_launcher_calls_same_isolated_environment_without_secret(self):
        interpreter = Path('mock-env/python')
        for flag, action in [('--key-status', 'status'), ('--configure-key', 'configure')]:
            with patch.object(sys, 'argv', ['studio.py', flag]), patch('studio.sync', return_value=(False, '')), patch('studio.prepare', return_value=interpreter), patch('studio.subprocess.call', return_value=0) as run, patch('studio.os.chdir'):
                self.assertEqual(studio.main(), 0)
                run.assert_called_once_with([str(interpreter), '-X', 'utf8', str(studio.ROOT / 'credential_cli.py'), action])


if __name__ == '__main__':
    unittest.main()
