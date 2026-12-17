# Dr. Emmanuel Bruce, PhD: Academic Portfolio & CV

The personal academic website of Dr. Emmanuel Bruce, Lecturer and Researcher at KAAF University, Ghana. It is a static site hosted on GitHub Pages.

## Structure

| File | Purpose |
|---|---|
| `index.html` | Main portfolio: about, research, publications, teaching, experience, education, talks, skills and contact |
| `cv.html` | Printable A4 curriculum vitae |
| `cv.pdf` | PDF export of `cv.html` (the site's "Download CV" button) |
| `assets/css/style.css` | Styles |
| `assets/js/main.js` | Publication search and filters, citation copy, experience filter, contact form, vCard |
| `assets/img/` | Portrait, headshot and social-share image |

## Updating content

- **Add a publication:** copy one `<li class="pub">` block in `index.html` and add the same entry to `cv.html`. Then update the counts in the hero stats and in `#pub-count`.
- **Regenerate the PDF:** open `cv.html` in Chrome or Edge, choose Print, then "Save as PDF" (A4, no headers or footers), and replace `cv.pdf`.
