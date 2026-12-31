# Keir authoring preparation — edition 5

For a model declaring `keir-dcm/5`, supply `params` on each configured program. Its type is the exact settings record named by the model. Its `defaults` are JSON object text with the initial values. Use the same declaration across the programs that share these settings. Use `null` on a program without settings. Keep values separate from the per-record `input` and the protected host arguments.

Use `params.field` to read a declared setting. A setting cannot grant permission or identify the authenticated person, tenant or operation. Use host-resolved IDs for references to existing records. Show only settings used by the program.

An example must state the expected result independently. Exercise both sides of a setting-dependent condition. Editing a setting needs a new check on those exact values, even if the compiled program and its expected result stay the same.
