"""Fast-forward the user's existing Destiny Studio checkout, never discard edits."""
from pathlib import Path
import os
import subprocess

ROOT = Path(__file__).resolve().parent
BRANCH = 'feature/destiny-v2'
REPOSITORY = 'zhengxiangliu6-bit/destiny-studio'
REMOTE_REF = 'refs/remotes/origin/' + BRANCH


def git(root, *args):
    result = subprocess.run(
        ['git', '-C', str(root), *args], check=True, stdin=subprocess.DEVNULL,
        capture_output=True, timeout=18,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        env={**os.environ, 'GIT_TERMINAL_PROMPT': '0', 'GCM_INTERACTIVE': 'Never',
             'GIT_SSH_COMMAND': 'ssh -o BatchMode=yes'},
    )
    return os.fsdecode(result.stdout).strip()


def check_checkout(root):
    if not (root / '.git').exists() or Path(git(root, 'rev-parse', '--show-toplevel')).resolve() != root:
        return '未检测到完整克隆，跳过自动更新。'
    origin = git(root, 'remote', 'get-url', 'origin').lower().removesuffix('.git')
    if origin not in {'https://github.com/' + REPOSITORY, 'git@github.com:' + REPOSITORY,
                      'ssh://git@github.com/' + REPOSITORY}:
        return 'origin 并非 Destiny-Studio，跳过自动更新。'
    if git(root, 'branch', '--show-current') != BRANCH:
        return '仅在 ' + BRANCH + ' 分支自动更新，未切换分支。'
    gitdir = Path(git(root, 'rev-parse', '--absolute-git-dir'))
    if any((gitdir / name).exists() for name in (
        'MERGE_HEAD', 'rebase-apply', 'rebase-merge', 'CHERRY_PICK_HEAD', 'REVERT_HEAD',
        'BISECT_START', 'sequencer', 'index.lock'
    )):
        return '检测到其他 Git 操作，稍后重试。'
    if git(root, 'status', '--porcelain', '--untracked-files=normal'):
        return '检测到本地修改或未跟踪文件，保留原样。请自行检查 git status。'
    return ''


def sync(root=ROOT):
    """Return (changed, message). Recheck after fetch in case the user switched branches."""
    try:
        reason = check_checkout(root)
        if reason:
            return False, reason
        old = git(root, 'rev-parse', 'HEAD')
        # No force flag, tags, submodules, reset, stash, pushes, or HTTP listener.
        git(root, 'fetch', '--quiet', '--no-tags', '--no-recurse-submodules', 'origin',
            'refs/heads/' + BRANCH + ':' + REMOTE_REF)
        new = git(root, 'rev-parse', '--verify', REMOTE_REF + '^{commit}')
        if old == new:
            return False, ''
        reason = check_checkout(root)
        if reason or git(root, 'rev-parse', 'HEAD') != old:
            return False, reason or '当前分支有变动，暂不更新。'
        try:
            git(root, 'merge-base', '--is-ancestor', old, new)
            git(root, 'merge', '--ff-only', '--no-edit', '--no-autostash', '--no-overwrite-ignore', new)
        except subprocess.CalledProcessError:
            return False, '无法安全快进，已跳过。请检查 git status 和分支历史。'
        return True, f'源码已更新 {old[:8]} → {new[:8]}'
    except FileNotFoundError:
        return False, '找不到 Git，跳过更新。'
    except (OSError, subprocess.SubprocessError):
        return False, '更新检查未完成，请检查网络、Git 登录和远程分支。仍可使用当前版本。'
