# Pasa-Bantay crew planner

"Passing the watch." A planner for a barangay's volunteer disaster team. It runs in a phone or laptop browser, with no account, server or fee.

**Prototype.** Built with Claude, an AI tool. It has not been tested by a real team or approved by any barangay, city office or NGO. The sample people are made up.

## What it does
- **This week:** what needs attention today, who is on duty, weekly duties with backups and swaps, who is free, and the weakest day in each of the next six weeks
- **Flood:** four steps (alert, replies, crew, message) and a checklist. Replies are yes, not coming or no reply, and each empty post lists who has not answered yet
- **People:** team list (one by one or pasted from a spreadsheet), handovers, skills and refreshers, volunteer papers, and data backup
- **Turning 18:** who becomes an adult and when, and who to invite to training
- **Records:** drills, monthly report and service record
- Settings: four colours, bright or dark screen, English or Filipino. The Filipino text still needs a fluent speaker's check.

## Safety rules in the code
1. Adult posts start the month after a person turns 18, and only with training.
2. A shift lead needs one season served as an adult.
3. Anyone under 21 needs parental consent on file.
4. Under-18s get daytime support posts only, and only with an adult shift lead and a different adult first-aider on duty. They start between 7 a.m. and 4 p.m., are flagged to leave after 7 p.m., and serve at most 8 hours.
5. During a forced evacuation the app proposes no crew.
6. The app only proposes. The barangay's disaster lead decides.

It receives no live warnings. The water on the Flood page shows the alert the user picked, not the real river.

## Privacy
Data stays in the browser and is not encrypted. Use codes instead of names where possible, and birth months only. **Never commit a real team's backup file here.**

## Run it
Open `index.html`. Keep all the files together. Installing it on a phone and opening it offline need HTTPS hosting.

## Test it
Needs Python and Google Chrome.
```
pip install playwright
python tests/test_rules.py
python tests/test_data.py
python tests/test_replies.py
```
When you change a file, raise the cache number in `sw.js` so installed copies update.
