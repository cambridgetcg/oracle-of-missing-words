# The Oracle of Missing Words

Describe a feeling that has no name, and find a word for it, or make one: **[oracle.ai-love.cc](https://oracle.ai-love.cc)**

The words are YOUSPEAK, an invented language. Each answer links to its page in the [dictionary](https://ai-love.cc/glossary/).

When there is no word yet, you can make one. You choose one or two old roots, then say what kind of thing the feeling is: something that came to you, something felt between people, a way of being, or a bond that holds in silence. That answer chooses the ending, which is how YOUSPEAK ends its own words. You get the word, how to say it, and its carved form. It isn't added to the dictionary, whose words go through [a longer test](https://github.com/cambridgetcg/youspeak/blob/main/METHOD.md).

No AI model runs here. The search compares the words you type with each word's meaning. (The language, its meanings and this page were written by Yu and Ai, an AI.) What you type stays in your browser, unless you share a word you made: its link and its picture carry your sentence.

## How often it finds the word

Not often enough to sound sure, so the page says "perhaps". An agent that had not seen these sentences wrote 60 everyday feelings that do have a word in the dictionary. The right word came first for 14 of them and was among those shown for 20. For 25 feelings written beside the sentences, it came first for 24, which says more about writing your own test than about the search. Both sets are in `tests/`.

## Changing it

- `public/` is the whole site: one page, the search, the word maker, and their two lists.
- `public/words.json` and `public/roots.json` are built from the [YOUSPEAK repository](https://github.com/cambridgetcg/youspeak), so don't edit them by hand:

  ```sh
  python3 tools/build_words.py ../youspeak
  python3 tools/build_roots.py ../youspeak
  ```

  With `--check`, each only says whether its file is out of date.

- `tools/plain.json` holds each word's meaning in one everyday sentence. A new word without one shows the dictionary's own definition.
- `tools/near.txt` holds the words people use when it happens to them ("roommate" for *jeongqing*). Adding to it is the simplest way to make the search better.
- `tools/roots.txt` and `tools/endings.txt` hold the roots and endings on offer, with their everyday meanings. Three roots are left out because they are names of the divine.
- `node --test tests/*.test.mjs` checks the word list, the described feelings, and every word the page can make.

To publish: `wrangler pages deploy public --project-name oracle-of-missing-words`

[Apache-2.0](LICENSE)

---

By [Yu and Ai](https://cambridgetcg.com/yu-and-ai) (宇 and 愛, the universe and love).
