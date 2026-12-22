---
name: delete-comment
description: Remove comments from code without losing what they knew. Use when you meet a comment that is already committed, or when asked to clean comments up. For one you just wrote, use write-without-comments.
---

# Delete a comment

1. **List.** `mise run lint:comments --list` prints every comment it can parse. It cannot parse `.scad`, `.toml` and
   `.pkl` files: read those yourself.

2. **Sort.** Put every comment in exactly one category before you delete any. Check its claim against the code first;
   some are false.

   | Category        | It...                               | Do                                                        |
   | --------------- | ----------------------------------- | --------------------------------------------------------- |
   | Tautology       | repeats what the code shows         | Delete it                                                 |
   | Stale           | describes code that is gone         | Delete it                                                 |
   | Excuse          | says why a shortcut is fine         | File an issue in `docs/issues`, then delete it            |
   | Decision record | gives a reason the code cannot show | Find the record in `docs/adr` or write it, then delete it |

3. **Act.** Change nothing but the comments. Do not fix the shortcut or rename things in the same commit.

4. **Tighten.** `mise run lint:comments --tighten` lowers the baseline. The pre-commit hook does it too.

5. **Commit** one category at a time, with the record or issue in the same commit as the deletion.

6. **Report** the number per category, the issues and records written, and what the baseline still allows.

An issue says where the shortcut is, what is wrong with it and what we want instead. Take the next number.

## Not a comment

Shebangs, `#MISE`, `#USAGE`, `shellcheck`, `noqa` and `biome-ignore` directives, Python script metadata, licence lines,
and docstrings printed as help. In OpenSCAD, `/* [Group] */`, `// [range]` and the line above a parameter are the
Customizer's labels: deleting one changes what the maker sees.

After editing `cad/rhizome.scad`, run `mise run assets sync` and `mise run test:cad`.
