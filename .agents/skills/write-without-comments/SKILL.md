---
name: write-without-comments
description: Write code that needs no comment. Use whenever you write or change code in this repository, and when you are about to add a comment or doc comment.
---

# Write code that needs no comment

Comments are banned, doc comments included. When you want to write one, ask what it would say:

| It would say           | Put it in                                  |
| ---------------------- | ------------------------------------------ |
| what this is or does   | a name                                     |
| how it behaves         | a test                                     |
| why it is this way     | a decision record: `mise exec -- adr new`  |
| what is wrong with it  | an issue in `docs/issues`                  |

- **Name:** give a number, condition or step a name: `const threadEngagement = 18`, not `18 // thread`. A block that
  needs a heading is a function.
- **Test:** the title states the rule, and the body shows the case that surprised you.
- **Decision record:** at most 75 lines. Look for an existing one first.
- **Issue:** where it is, what is wrong, what we want. Better still, fix it now.

If it fits none of these, it repeats the code. Leave it out. Do not hide it in a string, an unused variable or the
reason of a lint directive.

`mise run lint:comments` checks this at every commit. It cannot read `.scad`, `.toml` and `.pkl` files; the rule holds
there too. To remove a comment that already exists, use the `delete-comment` skill.
