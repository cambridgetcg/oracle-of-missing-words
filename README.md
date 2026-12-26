# The Oracle of Missing Words

Describe a feeling that has no name, and find the word made for it: **[oracle.ai-love.cc](https://oracle.ai-love.cc)**

The words are YOUSPEAK, an invented language. Each answer links to its page in the [dictionary](https://ai-love.cc/glossary/).

When there is no word yet, you can make one. You choose one or two old roots, then say what kind of thing the feeling is: something that came to you, something felt between people, a way of being for a while, or a bond that holds in silence. That answer chooses the ending, which is how YOUSPEAK ends its own words. You get the word, how to say it, and its carved form. It isn't added to the dictionary, whose words go through [a longer test](https://github.com/cambridgetcg/youspeak/blob/main/METHOD.md).

There is no AI model behind any of this. The search matches the words you type against each definition. What you type stays in your browser, unless you copy a link to a word you made: that link carries your sentence, and whoever you give it to can read it.

## Changing it

- `public/` is the whole site: one page, the search, and the word list.
- `public/words.json` and `public/roots.json` are built from the [YOUSPEAK repository](https://github.com/cambridgetcg/youspeak), so don't edit them by hand:

  ```sh
  python3 tools/build_words.py ../youspeak
  python3 tools/build_roots.py ../youspeak
  ```

  With `--check`, each only says whether its file is out of date.

- `tools/plain.json` holds each word's meaning in one everyday sentence. A new word without one shows the dictionary's own definition.
- `tools/roots.txt` and `tools/endings.txt` hold the roots and endings on offer, with their everyday meanings. Three roots are left out because they are names of the divine.
- `node --test tests/*.test.mjs` checks the word list, 25 described feelings and how words are put together.

To publish: `wrangler pages deploy public --project-name oracle-of-missing-words`

[Apache-2.0](LICENSE)
