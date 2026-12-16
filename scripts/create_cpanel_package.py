import os
import zipfile

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_ZIP = os.path.join(ROOT_DIR, "ahourai-cpanel-update.zip")

INCLUDE_FILES = [
    "app.js",
    "server.js",
    "package.json",
    "CPANEL_DEPLOY_GUIDE.md",
]

INCLUDE_DIRS = [
    "dist",
    "public",
]


def create_package():
    if os.path.exists(OUTPUT_ZIP):
        os.remove(OUTPUT_ZIP)

    added_count = 0
    with zipfile.ZipFile(OUTPUT_ZIP, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel_file in INCLUDE_FILES:
            full_path = os.path.join(ROOT_DIR, rel_file)
            if os.path.isfile(full_path):
                zf.write(full_path, rel_file)
                added_count += 1

        for rel_dir in INCLUDE_DIRS:
            dir_path = os.path.join(ROOT_DIR, rel_dir)
            if not os.path.isdir(dir_path):
                raise RuntimeError(f"Required directory missing: {rel_dir}. Run 'npm run build' first.")
            for root, _dirs, files in os.walk(dir_path):
                for file in files:
                    full_path = os.path.join(root, file)
                    arcname = os.path.relpath(full_path, ROOT_DIR)
                    zf.write(full_path, arcname)
                    added_count += 1

    size_kb = os.path.getsize(OUTPUT_ZIP) / 1024
    print(f"Created {OUTPUT_ZIP} ({added_count} files, {size_kb:.1f} KB)")


if __name__ == "__main__":
    create_package()
