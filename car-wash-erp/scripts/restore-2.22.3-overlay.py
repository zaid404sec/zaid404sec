from pathlib import Path, PurePosixPath
import tarfile

root = Path(__file__).resolve().parents[1]
archive = root / "pac-2.22.3-full-overlay.tar.gz"

if not archive.exists():
    print("2.22.3 overlay already expanded; nothing to restore.")
    raise SystemExit(0)

with tarfile.open(archive, "r:gz") as bundle:
    members = bundle.getmembers()
    if not members:
        raise SystemExit("2.22.3 overlay archive is empty.")
    for member in members:
        relative = PurePosixPath(member.name)
        if relative.is_absolute() or not relative.parts or ".." in relative.parts:
            raise SystemExit(f"Unsafe overlay path rejected: {member.name}")
        if not member.isfile():
            raise SystemExit(f"Only regular files are allowed in the overlay: {member.name}")
        source = bundle.extractfile(member)
        if source is None:
            raise SystemExit(f"Could not read overlay file: {member.name}")
        destination = root.joinpath(*relative.parts)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(source.read())

print(f"Restored {len(members)} verified candidate overlay files.")
