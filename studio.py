"""CMD-friendly local start, isolated dependencies and opt-out, fast-forward-only updates."""
from pathlib import Path
import argparse
import os
import subprocess
import sys
import threading
import venv

from studio_update import ROOT, sync


def log(text):
    print('[Destiny Studio] ' + text, flush=True)


def prepare(offline=False, repair=False):
    env = ROOT / '.venv-studio'
    python = env / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    marker = env / 'studio-requirements.txt'
    deps = ROOT / 'requirements-local.txt'
    native = ROOT / 'core/requirements.txt'
    stamp = deps.read_bytes() + b'\n' + native.read_bytes()
    if not python.is_file():
        if offline:
            raise RuntimeError('首次启动需要联网安装本地服务依赖，请运行 start.cmd。')
        log('正在创建项目独立环境 .venv-studio …')
        venv.EnvBuilder(with_pip=True).create(env)
        repair = True
    if repair or not marker.is_file() or marker.read_bytes() != stamp:
        if offline:
            raise RuntimeError('本地服务依赖有变动，请联网运行 start.cmd。')
        pip = [str(python), '-m', 'pip', 'install', '--disable-pip-version-check', '--retries', '1']
        subprocess.run([*pip, '-r', str(deps)], check=True)
        log('查找适配当前 Python 的星历安装包。缺少安装包时将使用内置浏览器计算。')
        wheel = subprocess.run([*pip, '--only-binary=:all:', '-r', str(native)],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if wheel.returncode:
            log('未能安装可选的 pyswisseph，跳过源码编译。可执行 start.cmd --repair 重试。')
        marker.write_bytes(stamp)
    return python


def watch(stop, interval=180):
    previous = ''
    while not stop.wait(interval):
        updated, message = sync()
        if updated:
            log(message + '。请保存探索进度，按 Ctrl+C 后重新运行 start.cmd，再刷新网页。')
        elif message and message != previous:
            log(message)
        previous = message


def main():
    parser = argparse.ArgumentParser()
    flags = parser.add_mutually_exclusive_group()
    flags.add_argument('--offline', action='store_true', help='Skip Git and package downloads')
    flags.add_argument('--update-only', action='store_true', help='Sync once and exit')
    flags.add_argument('--repair', action='store_true', help='Reinstall isolated project dependencies')
    flags.add_argument('--configure-key', action='store_true', help='Save DeepSeek Key in the OS vault')
    flags.add_argument('--key-status', action='store_true', help='Show credential status without revealing the Key')
    parser.add_argument('--after-update', action='store_true', help=argparse.SUPPRESS)
    args = parser.parse_args()
    os.chdir(ROOT)
    if not args.offline and not args.after_update:
        log('检查 feature/destiny-v2 更新 …')
        changed, message = sync()
        log(message or '本地代码已是最新。')
        if args.update_only:
            return int(bool(message) and not changed)
        if changed:
            # Load the new launcher before checking its dependency list. Do not loop on fetch.
            return subprocess.call([sys.executable, '-X', 'utf8', str(ROOT / 'studio.py'),
                                    '--after-update', *sys.argv[1:]])
    python = prepare(args.offline, args.repair)
    if args.configure_key or args.key_status:
        return subprocess.call([str(python), '-X', 'utf8', str(ROOT / 'credential_cli.py'),
                                'configure' if args.configure_key else 'status'])
    stop = threading.Event()
    if not args.offline:
        log('运行期间每 3 分钟检查一次源码更新。按 Ctrl+C 停止服务和检查。')
        threading.Thread(target=watch, args=(stop,), daemon=True).start()
    log('看到 Uvicorn running 后，打开 http://127.0.0.1:8765')
    try:
        return subprocess.call([str(python), '-m', 'uvicorn', 'app:app', '--host', '127.0.0.1',
                                '--port', '8765'])
    finally:
        stop.set()


if __name__ == '__main__':
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(0)
    except (OSError, RuntimeError, subprocess.CalledProcessError) as exc:
        log(f'启动未完成，请检查上方日志。{exc}')
        sys.exit(1)
