<a id="how-keir-works"></a>
# How Keir works: a guided tour

Follow one request from a user's words to a running extension.

The screens show [Daymark](https://github.com/rore/keir-demo-app), a task-management demo built with Keir. Daymark supplies the assistant, the screens, the approval flow and the task services. Keir supplies the language, the compiler and the runtime.

## 1. A user describes the behavior

> When I complete a task tagged ready, create a task titled Follow up in the same project.

An AI assistant turns the request into an extension, written in the Keir language. It composes the extension from the data and operations that the application exposes. Here, those include reading a task and creating one.

Keir's compiler checks the extension against the application's model. Only an extension that compiles can go further.

![Daymark's proposal: the agreed behavior, what stays outside it, and a Confirm and check button.](images/daymark-walkthrough/01-proposal.png)

*The application presents the proposed behavior in terms the user can review.*

## 2. The application tests it

The application runs the compiled extension on example data and compares the results with what was expected. The examples include cases where the extension should do nothing. The user's real tasks aren't touched.

<a id="run-the-approved-rule"></a>
## 3. The user approves it, then turns it on

Approval covers this exact compiled extension. Any change means new checks and a new approval.

Turning it on is a separate decision.

![The approved extension, still off, with a separate Turn on button.](images/daymark-walkthrough/03-approved.png)

## 4. It runs inside the application

When a matching task is completed, the application calls the Keir runtime with the activated extension. The extension asks for a follow-up task. The application's own task service checks permissions and creates it.

No AI request is made while it runs.

![The completed task shows that it created Follow up, which is now in the task list.](images/daymark-walkthrough/04-runtime.png)

*Follow up is an ordinary saved task that the user can open and edit.*

## Next

- [Run and change a small extension](quickstart.md).
- [See what extensions can express](customizations.md).
- [Look inside Keir](inside-keir.md): the model, the language, the compiler and the runtime.
- [Embed Keir](embedding.md) to connect your own data and operations.
