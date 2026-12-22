# Protect `main` on GitHub
1. Repo → Settings → Branches → Add branch ruleset (or classic protection rule) for `main`.
2. Enable: Require a pull request before merging; Require status checks to pass → select `verify` (from CI); Block force pushes; Restrict deletions.
3. Optional: Require 1 approval, and "Do not allow bypassing".
