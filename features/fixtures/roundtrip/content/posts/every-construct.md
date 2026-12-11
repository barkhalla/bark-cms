---
# a comment at the top
title: Every construct, once
date: 2026-11-30 # with a comment
topics: [science]
draft: false
extra_key_bark_does_not_know: { keep: me, order: [2, 1] }
---
Setext heading
==============

Second level, setext
--------------------

### An ATX heading ###

Text with *stars*, _underscores_, **double stars**, __double underscores__, ***both***, `code`, and a [link](https://example.org "with a title").
A line that ends with two spaces  
and a line that ends with a backslash\
and a reference [link][ref] and an autolink <https://example.org>.

* a star list
* with two items

+ a plus list
+ nested:
  1) a numbered list with parentheses
  2) second

3. a list that starts at three
4. four

- [ ] a task
- [x] done

***

Escapes: \*not emphasis\*, 2 \* 3, a_snake_case_word, 50% off, a # that is not a heading, [brackets] and [^note] and [TK: gap].

| Table | Header |
|:------|-------:|
| a     |      1 |

```js
const fenced = "code";
```

~~~
tilde fence
~~~

    indented code

<div class="callout">
  Raw <strong>HTML</strong> block.
</div>

Inline <kbd>HTML</kbd> and an image ![alt text](/media/cover.png) and ~~strikethrough~~.

[ref]: https://example.org/reference "Reference title"
[^note]: A footnote definition, written in the text.

Last line without a trailing newline