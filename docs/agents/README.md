<a id="agents-using-keir"></a>
# Use Keir with an assistant

Two different assistants can be involved: one that helps **you** add Keir to your application, and one inside your application that helps **your users** create extensions.

| I want to | Read |
| --- | --- |
| Have a coding assistant add Keir to my application | [Integration checklist](host-integration-assistant.md) |
| <a id="integrate-an-authoring-assistant"></a> Let my users create extensions with an assistant | [Let people create extensions](extension-assistant.md) |
| Add that to a Node.js application | [Embed Keir authoring](../../authoring-sdk/README.md) |
| Give my own assistant its Keir instructions | [Instructions for an assistant](authoring-companion.md) |

Your application supplies the model, the tools and the approval flow. A guide or an assistant never grants permissions.

The numbered `customer-authoring-guide` and `keir-authoring-skill` files in this folder are the instructions themselves, written for AI models. Released packages and their tests depend on the exact text, so older ones stay too. You don't need to read them.
