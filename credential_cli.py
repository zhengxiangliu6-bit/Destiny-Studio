"""Interactive local vault configuration. Never accept secrets via arguments or echo."""
import argparse
import getpass
import sys
import warnings

from credential_store import CredentialStore


def status(store):
    value = store.status()
    if value['storage'] == 'secure':
        if value['configured']:
            print('已保存在系统凭据管理器 · 重启后仍可使用')
            print('模型：' + value['model'])
            return 0
        print('尚未配置 DeepSeek。请运行 start.cmd --configure-key。')
    elif value['storage'] == 'locked':
        print('系统凭据暂不可读，请检查凭据管理器。')
    else:
        print('系统安全凭据不可用，请运行 start.cmd --repair 后重试。')
    return 1


def configure(store):
    value = store.status()
    if value['storage'] != 'secure':
        return status(store)
    if not sys.stdin.isatty() or not sys.stderr.isatty():
        print('请在交互式 CMD 窗口运行，禁止管道或重定向输入密钥。')
        return 1
    try:
        with warnings.catch_warnings():
            # Do not let getpass fall back to an echoed input.
            warnings.simplefilter('error', getpass.GetPassWarning)
            key = getpass.getpass(
                '输入 DeepSeek API Key（不会回显，已配置可直接回车保留）：'
                if value['configured'] else '输入 DeepSeek API Key（不会回显）：'
            ).strip()
        if not key and value['configured']:
            return status(store)
        if not key:
            print('未输入密钥，配置未更改。')
            return 1
        store.save(key, value['model'])
    except (EOFError, KeyboardInterrupt, getpass.GetPassWarning):
        print('已取消配置或终端不支持隐藏输入。')
        return 1
    except (ValueError, RuntimeError):
        # Do not print exceptions originating from the credential backend.
        print('配置未确认保存。请检查密钥格式和系统凭据管理器。')
        return 1
    return status(store)


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=('configure', 'status'))
    args = parser.parse_args(argv)
    store = CredentialStore()
    return configure(store) if args.action == 'configure' else status(store)


if __name__ == '__main__':
    sys.exit(main())
