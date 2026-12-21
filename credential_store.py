"""Store DeepSeek credentials in the current OS user's secure credential vault."""
import json
from threading import RLock

SERVICE = 'Destiny Studio / DeepSeek'
ACCOUNT = 'local-model'
DEFAULT_MODEL = 'deepseek-flash'


def secure_backend():
    try:
        import keyring
        backend = keyring.get_keyring()
        if type(backend).__module__.startswith((
            'keyring.backends.Windows', 'keyring.backends.macOS',
            'keyring.backends.SecretService', 'keyring.backends.kwallet',
            'keyring.backends.libsecret',
        )):
            return backend
    except Exception:
        pass
    return None


class CredentialStore:
    def __init__(self, backend_factory=secure_backend):
        self.backend_factory = backend_factory
        self.lock = RLock()
        self.session = None

    def read(self):
        with self.lock:
            if self.session is not None:
                return self.session, 'session'
            try:
                backend = self.backend_factory()
                if backend is not None:
                    value = backend.get_password(SERVICE, ACCOUNT)
                    if value:
                        data = json.loads(value)
                        return (data['key'], data['model']), 'secure'
                    return None, 'secure'
            except Exception:
                pass
            return None, 'unavailable'

    def status(self):
        data, storage = self.read()
        return {'configured': bool(data), 'model': data[1] if data else DEFAULT_MODEL,
                'storage': storage}

    def save(self, key, model):
        with self.lock:
            existing, storage = self.read()
            if key is None:
                if not existing:
                    raise ValueError('请先填写 API Key。')
                key = existing[0]
            data = (key, model)
            try:
                backend = self.backend_factory()
                if backend is not None:
                    backend.set_password(SERVICE, ACCOUNT, json.dumps({'key': key, 'model': model}))
                    self.session = None
                    return self.status()
            except Exception:
                if storage == 'secure':
                    raise RuntimeError('系统凭据保存失败，原密钥未主动清除。请检查系统凭据管理器。') from None
            self.session = data
            return self.status()

    def clear(self):
        with self.lock:
            try:
                backend = self.backend_factory()
                if backend is not None:
                    if backend.get_password(SERVICE, ACCOUNT):
                        backend.delete_password(SERVICE, ACCOUNT)
                elif self.session is None:
                    raise RuntimeError()
            except Exception:
                raise RuntimeError('无法确认系统凭据已删除，请检查系统凭据管理器。') from None
            self.session = None
            return self.status()
