# Token benchmark: plain vs Jimmy

Model: `claude-sonnet-5-5`. 12 prompts x 3 runs each, averaged.

| Prompt | Kind | Out plain | Out Jimmy | Out change | Longest para (sentences) plain / Jimmy |
| :--- | :--- | ---: | ---: | ---: | :--- |
| design-login | design | 2344 | 2041 | -13% | 1.7 / 0.7 |
| design-queue | design | 1468 | 1821 | 24% | 2.0 / 0.7 |
| debug-null | debug | 729 | 1225 | 68% | 1.3 / 2.0 |
| debug-cors | debug | 907 | 1545 | 70% | 2.0 / 1.0 |
| explain-rebase | explain | 667 | 1748 | 162% | 1.0 / 2.0 |
| explain-jwt | explain | 1465 | 2659 | 81% | 3.3 / 0.3 |
| build-cli | build | 4381 | 1713 | -61% | 3.0 / 1.0 |
| build-api | build | 2713 | 1588 | -41% | 3.0 / 1.0 |
| choose-db | decision | 584 | 1265 | 117% | 1.0 / 1.3 |
| choose-deploy | decision | 1130 | 1460 | 29% | 3.3 / 0.7 |
| track-envs | tracking | 1350 | 1370 | 1% | 2.3 / 0.3 |
| review-fn | review | 757 | 1995 | 164% | 1.0 / 1.3 |

## Totals

| Metric | Plain | Jimmy | Change |
| :--- | ---: | ---: | ---: |
| Output tokens | 18496 | 20429 | 10% |
| Input tokens (includes rules block) | 14329 | 20185 | 41% |
| Input + output | 32825 | 40614 | 24% |
| Words per reply | 331 | 315 | -5% |
| Bullets + table rows + diagrams per reply | 14.7 | 24.3 | |
