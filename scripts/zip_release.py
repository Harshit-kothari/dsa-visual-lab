"""Package a build with Python's standard library; no dependency installation."""
import pathlib
import subprocess
import zipfile
root = pathlib.Path(__file__).resolve().parents[1]
for target in ('web', 'extension'):
    folder = root / 'dist' / target
    if not (folder / 'index.html').exists():
        raise SystemExit('Run npm run build first.')
    destination = root / 'dist' / f'dsa-visual-lab-{target}.zip'
    with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(folder.rglob('*')):
            if file.is_file():
                archive.write(file, file.relative_to(folder))
    print(destination)

destination = root / 'dist' / 'dsa-visual-lab-source.zip'


def source_files():
    # A release should never pick up an unrelated local file or a private
    # example simply because it was saved in the checkout.
    if (root / '.git').exists():
        output = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root)
        paths = (root / name.decode('utf-8') for name in output.split(b'\0') if name)
    else:
        # Support rebuilding a downloaded source archive without Git.
        paths = root.rglob('*')
    for file in paths:
        relative = file.relative_to(root)
        if any(part in {'dist', '.git', 'node_modules', '__pycache__', '.DS_Store'}
               or part.startswith('.env') for part in relative.parts):
            continue
        if file.is_symlink() or not file.resolve().is_relative_to(root):
            raise ValueError(f'Unexpected source path: {relative}')
        if file.is_file() and file.suffix not in {'.log', '.pyc', '.pem', '.key'}:
            yield relative


with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED) as archive:
    for relative in sorted(source_files()):
        archive.write(root / relative, pathlib.Path('dsa-visual-lab') / relative)
print(destination)
