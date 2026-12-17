"""Package a build with Python's standard library; no dependency installation."""
import pathlib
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
excluded = {'dist', '.git', 'node_modules', '__pycache__'}
with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(root.rglob('*')):
        relative = file.relative_to(root)
        if file.is_file() and not any(part in excluded for part in relative.parts) and file.suffix != '.log':
            archive.write(file, pathlib.Path('dsa-visual-lab') / relative)
print(destination)
