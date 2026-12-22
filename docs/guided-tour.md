# How Keir works

Keir lets people add their own rules to an app, safely, by asking for them in plain language.

This page follows one rule from request to result. The screenshots show [Daymark](https://github.com/rore/keir-demo-app), a small task app built to demonstrate Keir.

## 1. Someone asks for a rule

Maya wants a reminder to follow up on finished work. She types:

> When I complete a task tagged ready, create a task titled Follow up in the same project.

An AI assistant writes the rule in the Keir language. It can only use what the app offers. Here, that includes reading a task and creating one.

Then **Keir's compiler checks the rule**. If the rule uses something the app doesn't offer, it is rejected.

![The proposal says what the rule does and what it leaves alone.](images/daymark-walkthrough/01-proposal.png)

## 2. The app tries it out

The app runs the rule on made-up tasks and compares the results with what Maya expects. Her real tasks aren't touched.

<a id="run-the-approved-rule"></a>
## 3. Maya decides

She approves the rule, then turns it on. These are separate steps, so nothing starts running by accident.

![The approved rule, still off, with a Turn on button.](images/daymark-walkthrough/03-approved.png)

## 4. The rule runs

Maya completes a task tagged **ready**. **Keir's runtime runs the rule**, and the rule asks the app to create the follow-up. The app checks that Maya is allowed to do that, then saves the task.

No AI is involved at this point. The rule does the same thing every time.

![The completed task shows that it created Follow up, which is now in the task list.](images/daymark-walkthrough/04-runtime.png)

## Who does what

| | |
| --- | --- |
| **The AI assistant** | Writes the rule. |
| **Keir** | Checks the rule and runs it. |
| **The app** | Decides what rules may do, checks permissions, and saves the data. |
| **The person** | Decides what they want, and when to turn it on. |

## Next

- [Run a small example yourself](quickstart.md)
- [See more rules](customizations.md)
- [Add Keir to your app](embedding.md)
