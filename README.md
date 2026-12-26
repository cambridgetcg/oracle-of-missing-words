# The Oracle of Missing Words

Describe a feeling that has no name, and find the word made for it: **[oracle.ai-love.cc](https://oracle.ai-love.cc)**

The words are YOUSPEAK, an invented language. Each answer links to its page in the [dictionary](https://ai-love.cc/glossary/), which shows how the word was made.

It matches the words you type against the words in each definition. There is no AI model behind it, and what you type stays in your browser.

## Changing it

- `public/` is the whole site: one page, the search, and the word list.
- `public/words.json` is built from the [YOUSPEAK repository](https://github.com/cambridgetcg/youspeak), so don't edit it by hand:

  ```sh
  python3 tools/build_words.py ../youspeak
  python3 tools/build_words.py ../youspeak --check
  ```

- `tools/plain.json` holds definitions in everyday words. Words without one show the dictionary's own definition, so adding a sentence there is the most useful thing you can do.
- `node --test tests/*.test.mjs` checks the word list and 24 described feelings.

To publish: `wrangler pages deploy public --project-name oracle-of-missing-words`

[Apache-2.0](LICENSE)
