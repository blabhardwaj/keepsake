# Bug log

| # | Symptom | Cause | Fix | Guarding test |
|---|---|---|---|---|
| 1 | A 20,000 character log on one line took 832 ms to fingerprint | The normalizing patterns ran over the whole line | Cap each line at 1,000 characters before normalizing. The same log now takes about 2 ms | None yet |
| 2 | The same Node error gave different fingerprints on different hosts | Node's own stack frames, worker names, EC2 hostnames and IPv6 addresses were not normalized | Skip Node's own frames and replace the other three with placeholders | None yet |
| 3 | The incidents page crashed with `WIDE is not defined` | A constant was renamed in one place only | Use the same name in both places | `npm run lint` |
| 4 | Lint passed while bug 3 was in the code | The ESLint config never matched `.jsx` files | Add `**/*.{js,jsx}` to the config. It then found nine functions over the size limit, which were split | `npm run lint` |
| 5 | On a wide screen the daily chart's text and line were far too big | The chart was one SVG that scaled its text with its width | Scale only the line, and place the labels with HTML | None, checked by eye from 320 to 3840 px |
| 6 | On a phone the status in "Top recurring" was cut off | The cell padding was too wide for the screen | Use less padding on small screens | None, checked by eye |
| 7 | The postmortem page said "open again" for an incident that was never resolved | One message covered both cases | Reword it so it's true for both | None yet |
| 8 | Reporting an error again showed the last fix as good, even when it had already failed | The match result left out the recurred flag | Return `recurred` with every match and say the fix didn't hold | None yet |
| 9 | A MongoDB timeout listed an out of memory pod and an S3 error as similar | One shared word like `kubernetes` was enough to pass the minimum score, and the AI kept returning platform words as keywords | Raise the minimum score from 2 to 3 and tell the AI to leave platform words out. Seven real examples then matched correctly | None yet |
