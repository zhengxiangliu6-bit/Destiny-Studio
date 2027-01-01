"""Persist credentials only in the current user's trusted OS vault."""
import json
import sys
from threading import RLock

SERVICE = 'Destiny Studio / DeepSeek'
ACCOUNT = 'local-model'
DEFAULT_MODEL = 'deepseek-flash'
TRUSTED_MODULES = {
    'keyring.backends.Windows', 'keyring.backends.macOS',
    'keyring.backends.SecretService', 'keyring.backends.kwallet', 'keyring.backends.libsecret',
}


def secure_backend():
    try:
        if sys.platform == 'win32':
            # Use the native Windows vault even if a global keyring configuration
            # selects a different backend. Persist across Windows logon sessions.
            from keyring.backends.Windows import WinVaultKeyring
            backend = WinVaultKeyring()
            if backend.priority <= 0:
                return None
            backend.persist = 'local machine'
            return backend
        import keyring
        backend = keyring.get_keyring()
        if type(backend).__module__ == 'keyring.backends.chainer':
            # Never use a chained backend's automatic fallback to a plain text provider.
            providers = backend.backends
        else:
            providers = [backend]
        return next((b for b in providers if type(b).__module__ in TRUSTED_MODULES), None)
    except Exception:
        return None


class CredentialStore:
    def __init__(self, backend_factory=secure_backend):
        self.backend_factory = backend_factory
        self.lock = RLock()

    @staticmethod
    def _read_vault(backend):
        raw = backend.get_password(SERVICE, ACCOUNT)
        if not raw:
            return None
        data = json.loads(raw)
        key, model = data['key'], data['model']
        if not isinstance(key, str) or not key or model not in (DEFAULT_MODEL, 'deepseek-v4-pro'):
            raise ValueError()
        return key, model

    def read(self):
        with self.lock:
            try:
                backend = self.backend_factory()
                if backend is not None:
                    return self._read_vault(backend), 'secure'
            except Exception:
                return None, 'locked'
            return None, 'unavailable'

    def status(self):
        data, storage = self.read()
        return {'configured': bool(data), 'model': data[1] if data else DEFAULT_MODEL,
                'storage': storage}

    def save(self, key, model):
        with self.lock:
            existing, storage = self.read()
            if storage == 'locked':
                raise RuntimeError('无法读取系统凭据，请解锁或检查凭据管理器。')
            if key is None:
                if not existing:
                    raise ValueError('请先填写 API Key。')
                key = existing[0]
            if not isinstance(key, str) or not 1 <= len(key) <= 500 or any(not 33 <= ord(c) <= 126 for c in key):
                raise ValueError('API Key 格式无效。')
            if model not in (DEFAULT_MODEL, 'deepseek-v4-pro'):
                raise ValueError('模型无效。')
            try:
                backend = self.backend_factory()
            except Exception:
                backend = None
            if backend is None:
                raise RuntimeError('系统安全凭据不可用，未保存。请运行 start.cmd --repair 后重试。')
            try:
                backend.set_password(SERVICE, ACCOUNT, json.dumps({'key': key, 'model': model}))
                if self._read_vault(backend) != (key, model):
                    raise RuntimeError()
                return {'configured': True, 'storage': 'secure', 'model': model}
            except Exception:
                raise RuntimeError('无法确认凭据写入成功，请检查系统凭据管理器。') from None

    def clear(self):
        with self.lock:
            try:
                backend = self.backend_factory()
                if backend is None:
                    raise RuntimeError()
                if backend.get_password(SERVICE, ACCOUNT):
                    backend.delete_password(SERVICE, ACCOUNT)
                if backend.get_password(SERVICE, ACCOUNT):
                    raise RuntimeError()
                return {'configured': False, 'storage': 'secure', 'model': DEFAULT_MODEL}
            except Exception:
                raise RuntimeError('无法确认系统凭据已删除，请检查系统凭据管理器。') from None
