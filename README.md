# Demystifying ACID & CAP: study site
Static site: topics with reading, workbook and tutorial views, search, progress tracking, flash cards, quiz and the Partition Panic game. No build step needed.

## Publish on GitHub Pages
    git init -b main && git add . && git commit -m "Study site"
    git remote add origin https://github.com/<you>/<repo>.git
    git push -u origin main
Then in the repository: Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Preview locally
    python3 -m http.server

## Update the content
Replace the books in `downloads/` or the files in `tutorials/`, then run `python3 scripts/build.py` (needs pandoc).
Flash cards and quiz questions are at the top of `app.js`.
