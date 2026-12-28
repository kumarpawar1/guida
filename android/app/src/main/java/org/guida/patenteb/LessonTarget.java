/* Guida Android. SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;

/** A watch URL comes from validated local catalogue data, never from web content. */
final class LessonTarget {
    static final String YOUTUBE = "com.google.android.youtube";
    static final String PLAYLIST = "https://www.youtube.com/playlist?list=PLeElMBPRBhOA";
    private final String url;
    private LessonTarget(String url) { this.url = url; }
    static LessonTarget valid(String id, int start, int duration) {
        if (id == null || !id.matches("[A-Za-z0-9_-]{11}") || start < 0 ||
            start >= duration || duration > 99999) return null;
        return new LessonTarget("https://www.youtube.com/watch?v=" + id + "&t=" + start + "s");
    }
    static LessonTarget playlist() { return new LessonTarget(PLAYLIST); }
    String watch() { return url; }

    interface Opener {
        boolean open(String url, String appPackage);
        boolean browser(String url);
    }
    boolean launch(boolean browserOnly, Opener opener) {
        // An explicit choice of Browser must never fall back to the same YouTube app.
        if (browserOnly) return opener.browser(url);
        return opener.open(url, YOUTUBE) || opener.browser(url) || opener.open(url, null);
    }
}
