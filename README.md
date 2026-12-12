# 公民考试练习 (Citizenship Test Practice, Chinese)

Study and mock-exam app for the 20 civics questions that applicants aged 65+ with 20+ years as a permanent resident (the "65/20" rule) study. They may take the test in Chinese. The officer asks 10 of the 20 and 6 correct answers pass.

- **Study:** the 20 questions and answers in Simplified Chinese with English beneath, with read-aloud.
- **Mock exam:** 10 random questions, read aloud in Mandarin. Answer by voice, then self-confirm, then see the score.
- A simple password screen is a speed bump, not real security (static hosting).

Static site, no build step. Open `index.html` or serve the folder (`python3 -m http.server`). Voice needs HTTPS or localhost, and Chrome or Safari for speech recognition.

## Keeping answers current

Edit `OFFICIALS` at the top of `questions.js`: Speaker, President and Vice President from
<https://www.uscis.gov/citizenship/testupdates>, and the governor from <https://www.usa.gov/states-and-territories>. The test uses whoever holds the office on the interview day.

## Source and caveats

- Questions: USCIS M-1778, *128 Civics Questions and Answers (2025 version)*; the 20 asterisked questions.
- The Chinese translations are unofficial. Have a Chinese speaker proofread them.
- The 2025 list applies to N-400s filed on or after Oct 20, 2025. Earlier filings take the 2008 test, which has a different set of 20 questions.
