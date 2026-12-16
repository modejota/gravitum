# Architecture decision records

Each record explains why the code is the way it is. The code says what it does; these files say what we traded for it.

| ADR                                                 | Title                               | Type         |
| --------------------------------------------------- | ----------------------------------- | ------------ |
| [0000](0000-tech-stack.md)                          | Tech stack                          | Architecture |
| [0001](0001-ai-tutor.md)                            | AI tutor: design, security and cost | Architecture |
| [0002](0002-web-security-headers.md)                | Web security headers                | Technical    |
| [0003](0003-deployment.md)                          | Deployment                          | Architecture |
| [0004](0004-physics-in-the-browser.md)              | Physics in the browser              | Technical    |
| [0005](0005-accessibility-and-responsive-layout.md) | Accessibility and responsive layout | Technical    |
| [0006](0006-predict-before-check.md)                | Predict before check                | Product      |

## Writing a record

Copy [template.md](template.md) and take the next number. Write one only when the decision is hard to reverse, would
surprise a reader without context, and came from a real trade-off. A record describes the current state: when the code
changes, rewrite it, and leave the history to git.

A record can cover one decision or a whole area, such as the tutor's security, with one `###` section per sub-decision.
Keep each sub-decision short and give it its own reason.
