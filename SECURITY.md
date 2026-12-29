# Security

Report a vulnerability privately through [GitHub's private vulnerability reporting](https://github.com/priemskiyyy/muse/security/advisories/new), not in a public issue. Include the version and the smallest example that shows the problem, with personal data and keys removed.

What Muse promises:

- No text of a question or an answer is in `diagnostics` or in a log. A `MuseError` about a wrong input says which field is wrong and what the schema says about it.
- A store gets a fingerprint of the question and never the question. It does get the answer, because that is what it is for.
- A client gets no price, no name of a model and no issue.
- A text in `untrusted` cannot close its own mark. **That makes an attack harder and not impossible.** A model may still believe what it reads there, so never let an answer do something on its own that you would not let a stranger do.
