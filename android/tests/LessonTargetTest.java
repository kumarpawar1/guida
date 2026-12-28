/* Offline tests for the same URL validator and opener used in Guida.
   SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;
import java.util.List;

public final class LessonTargetTest {
    private static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    private static void routes(LessonTarget target, String expected) {
        check(expected.equals(target.watch()));
        for (int mask = 0; mask < 16; ++mask) {
            boolean youtube = (mask & 1) != 0, browser = (mask & 2) != 0,
                    generic = (mask & 4) != 0, browserOnly = (mask & 8) != 0;
            List<String> attempts = new ArrayList<>();
            boolean success = target.launch(browserOnly, new LessonTarget.Opener() {
                @Override public boolean open(String url, String pkg) {
                    check(expected.equals(url));
                    check(!browserOnly);
                    check(pkg == null || "com.google.android.youtube".equals(pkg));
                    attempts.add(pkg == null ? "generic" : "app");
                    return pkg == null ? generic : youtube;
                }
                @Override public boolean browser(String url) {
                    check(expected.equals(url));
                    attempts.add("browser");
                    return browser;
                }
            });
            check(success == (browserOnly ? browser : youtube || browser || generic));
            check(String.join(",",attempts).equals(browserOnly ? "browser" :
                    youtube ? "app" : browser ? "app,browser" : "app,browser,generic"));
        }
    }
    public static void main(String[] args) throws Exception {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        int count = 0;
        String line;
        while ((line = in.readLine()) != null) {
            String[] row = line.split("\t");
            String id = row[0];
            int t = Integer.parseInt(row[1]), duration = Integer.parseInt(row[2]);
            LessonTarget lesson = LessonTarget.valid(id, t, duration);
            check(lesson != null);
            routes(lesson, "https://www.youtube.com/watch?v=" + id + "&t=" + t + "s");
            check(LessonTarget.valid(id,-1,duration) == null);
            check(LessonTarget.valid(id,duration,duration) == null);
            count++;
        }
        check(LessonTarget.valid(null,0,1) == null);
        check(LessonTarget.valid("not an ID..",0,1) == null);
        check(LessonTarget.valid("example.com",0,1) == null);
        check(count==265);
        routes(LessonTarget.playlist(),"https://www.youtube.com/playlist?list=PLeElMBPRBhOA");
        System.out.println("PASS "+count+" chapter URLs + playlist, 16 simulated app/browser scenarios per URL");
    }
}
