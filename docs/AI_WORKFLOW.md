# How AI was used

## Who did what

I set up this repository, wrote the original feature list, and asked Claude to complete the assignments. Claude planned the code, wrote the app, the three demos and the tests, and ran the first browser checks.

## Prompts

The prompts were written in Banglish. In English they were:

1. "I have logged in to the internship portal. Complete all the tasks there, and tell me what you need."
2. "Use the Claude extension in Chrome and complete the full internship work."
3. "Complete all the FlyRank assignments and the rest."

These are broad prompts. Claude read the assignment briefs and this repository's README to work out the details.

## Problems found while checking

| Problem | How it was found | Fix |
|---|---|---|
| The page was 34 px too wide on a 375 px phone | Browser check at phone width | Grid columns changed to `minmax(0, 1fr)` in `css/style.css` |
| `toISOString()` would show yesterday's date until 6 am in Dhaka | Considered while planning the date code | `dateKey()` uses the local date |
| A task name could be read as HTML | Tested with an `<img onerror>` task name | Names are written with `textContent` |

## Review status

The corrections in the table above were found and fixed by Claude while testing its own code. I have not made manual code changes yet. When I do, I will list them here with the commit links.
