"""Exercise fast-forward and refusal paths using two disposable checkouts, without GitHub."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from studio_update import BRANCH, REPOSITORY, git, sync


@unittest.skipUnless(shutil.which('git'), 'Git unavailable')
class UpdateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        base = Path(self.temp.name).resolve()
        self.remote, self.local = base / 'remote', base / 'working folder'
        config = patch.dict(os.environ, {'GIT_CONFIG_NOSYSTEM': '1', 'GIT_CONFIG_GLOBAL': os.devnull})
        config.start()
        self.addCleanup(config.stop)
        self.remote.mkdir()
        git(self.remote, 'init', '-b', BRANCH)
        self.commit(self.remote, 'original')
        git(base, 'clone', str(self.remote), str(self.local))
        self.commit(self.remote, 'release')

    @staticmethod
    def commit(root, text):
        (root / 'example').write_text(text, encoding='utf8')
        git(root, 'add', 'example')
        git(root, '-c', 'user.name=UpdateTest', '-c', 'user.email=test@example.invalid',
            'commit', '-m', text)

    def run_sync(self, after_fetch=None):
        def local_transport(root, *args):
            if args == ('remote', 'get-url', 'origin'):
                return 'https://github.com/' + REPOSITORY + '.git'
            out = git(root, *args)
            if args[0] == 'fetch' and after_fetch:
                after_fetch()
            return out
        with patch('studio_update.git', side_effect=local_transport):
            return sync(self.local)

    def test_fast_forward_only_once(self):
        changed, message = self.run_sync()
        self.assertTrue(changed, message)
        self.assertEqual(git(self.local, 'rev-parse', 'HEAD'), git(self.remote, 'rev-parse', 'HEAD'))
        self.assertEqual(self.run_sync(), (False, ''))

    def test_edited_file_and_untracked_file(self):
        file = self.local / 'example'
        file.write_text('user changes', encoding='utf8')
        self.assertFalse(self.run_sync()[0])
        self.assertEqual(file.read_text(encoding='utf8'), 'user changes')
        file.write_text('original', encoding='utf8')
        (self.local / 'notes').touch()
        self.assertFalse(self.run_sync()[0])

    def test_worktree_edited_during_fetch(self):
        changed, _ = self.run_sync(lambda: (self.local / 'new-file').touch())
        self.assertFalse(changed)
        self.assertEqual(git(self.local, 'log', '-1', '--format=%s'), 'original')

    def test_local_commits_are_not_rebased(self):
        self.commit(self.local, 'local')
        self.assertFalse(self.run_sync()[0])
        self.assertEqual(git(self.local, 'log', '-1', '--format=%s'), 'local')

    def test_skip_wrong_remote_branch_and_missing_checkout(self):
        self.assertIn('origin', sync(self.local)[1])
        git(self.local, 'checkout', '-b', 'independent')
        self.assertFalse(self.run_sync()[0])
        self.assertEqual(git(self.local, 'branch', '--show-current'), 'independent')
        self.assertFalse(sync(self.local.parent)[0])

    def test_timeout_keeps_current_version(self):
        with patch('studio_update.git', side_effect=subprocess.TimeoutExpired('git', 18)):
            changed, msg = sync(self.local)
        self.assertFalse(changed)
        self.assertIn('当前版本', msg)
