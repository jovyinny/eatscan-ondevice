package com.eatscan.app.scan

/** Where [word] stands as a whole word in [text]; letters or digits on either side mean it is part of another word. */
fun wholeWords(text: String, word: String): Sequence<IntRange> = sequence {
    var from = 0
    while (true) {
        val i = text.indexOf(word, from)
        if (i < 0) break
        val end = i + word.length
        val before = text.getOrNull(i - 1)
        val after = text.getOrNull(end)
        if ((before == null || !before.isLetterOrDigit()) && (after == null || !after.isLetterOrDigit())) yield(i until end)
        from = i + 1
    }
}
