# 0006. Predict before check

- **Status:** Accepted
- **Type:** Product
- **Date:** 2026-12-15
- **Related:** [0001](0001-ai-tutor.md), [0004](0004-physics-in-the-browser.md), [0005](0005-accessibility-and-responsive-layout.md)

## Context

The brief asks for an experience that explains the law to an adult with no physics background, with at least one
interactive element the user manipulates and sees the effect of. We aimed at young adults between the last years of
secondary school and a first basic physics course, roughly 16 to 21 years old ([0000](0000-tech-stack.md)).

The first labs let the learner move a control and see the result at once, which made it easy to look without thinking.
Asking for a guess from the first scroll, though, made newcomers bet on a law they had not read yet.
The original idea was to have them draw the expected trajectory and score the drawing, but that only fit the cannon and
needed an accessible drawing canvas.

### Constraints

- **Imposed:** the law is explained and understood; at least one interactive element.
- **Chosen:** every prediction is graded by code with the same physics that produces the result
  ([0001](0001-ai-tutor.md)).

## Decision

### The result stays hidden until the learner commits

- Each of the five labs asks a multiple-choice question about what will happen with the current settings. The right
  option comes from the same physics as the result, never from fixed text per case.
- The result stays blurred and inert until the learner picks an option and presses "Check". The first answer counts,
  and changing the settings locks the result again with a new question. A running tally shows how many predictions
  were right.
- When the tutor operates a lab, the prediction is skipped and not counted. Predictions are for the learner's own
  exploration.
- The question works with a keyboard and a screen reader, and the verdict is announced when it appears.
- Predictions belong to an assessment mode that is off by default, so a first visit reads the content straight through
  and the labs show their result at once. The gallery uses the same mechanics to ask, before the nudge test, whether an
  orbit will survive it.
- The mode is reachable in three ways. The settings switch ("Predict before seeing") stays in the header. The end of
  book I invites the learner to switch to the assessment mode: it turns the mode on, announces it, moves the focus to
  the main content and scrolls back to the top so the experiments can be done again, and while the mode is on the same
  place offers "Back to exploring". Book II has a single prediction per orbit, so there the nudge section offers to
  make that prediction in place, with no scroll, and moves the focus to the question.

### Quizzes reuse the predictions, and work without AI

- When the tutor asks a prediction question, it only picks the lab and its settings. The question, the options and the
  answer are the ones the lab itself would ask, so the model cannot get them wrong.
- Each chapter has two or three exercises written as data, graded by the same code. Without a model, "Test yourself"
  still works and still updates the learner's progress.

### An energy chapter that bridges to book II

Book II talks about kinetic, potential and conserved total energy, but book I never taught gravitational energy, and
Newton's cannon already mentioned escape speed without explaining it. Chapter VI, "Bound or free: energy", fills that
gap: kinetic and potential energy, their conservation, bound versus free bodies, and escape speed, with an interactive
plate. The source is the Feynman Lectures, vol. I, ch. 13. It sits after Kepler and just before the door to book II,
where energy is used, so existing chapter ids, links and saved state did not change.

## Alternatives considered

| Option                                     | Why not                                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Predictions on by default                  | A guess before reading the theory is a coin toss, and the first screen turned into a wall. |
| Drawing the predicted trajectory           | Costly to make accessible, and it only applied to one lab.                                 |
| Model-written options for prediction items | The answer could not be checked, and the quiz would not work without AI.                   |
| A second, AI-free quiz                     | Two quizzes to maintain; the offline exercises reuse the card and the grading.             |
| The energy chapter right after the cannon  | Slightly more natural, but it meant renumbering Kepler and its cross-references.           |

## Consequences

- **Gains:** learners commit to an idea before they see the answer, and the answer can never diverge from the result
  shown. Predictions are accessible, and the tutor operates the labs unchanged.
- **Costs we accept:** prediction questions are fixed per lab. The classifier's list of misconceptions still centres
  on book I, so the newer concepts only have closed exercises.
- **Revisit if:** most learners never reach the invitations or the switch, or a lab needs an open-ended prediction that multiple choice cannot express.

## Verification

Unit tests check the predictors and the offline exercises against the physics. `gravity.feature` covers a locked
result, a wrong guess and its explanation, and the end-of-book invitation in both directions. `orbits.feature` covers
the offer in the nudge section, and `i18n.feature` checks that the assessment mode survives a reload. Scenarios that
need predictions carry the `@assessment` tag, which turns the mode on before the page loads.
