# Nagar Mitra

Nagar Mitra is a standalone civic issue-reporting webpage.

## Pages

- [Home](index.html)
- [Issue tracker](issues.html)
- [About](about.html)

## Run locally

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173/index.html`.

## Data and privacy

- Repository statistics are loaded live from this GitHub repository.
- Issue lists and report submission use the upstream project issue tracker.
- Report details are stored only in the browser's local storage.
- Submitting a report opens a pre-filled GitHub issue for the user to review and publish.
- This demo does not send reports to or claim integration with a municipal authority.

The site is implemented with plain HTML, CSS and JavaScript and can be hosted by GitHub Pages.
