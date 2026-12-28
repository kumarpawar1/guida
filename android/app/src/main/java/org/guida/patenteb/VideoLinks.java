/* Guida Android. SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The study view never hosts a video surface. Android brings the YouTube app
 * or a browser to the foreground. Both receive the same public watch URL.
 */
final class VideoLinks implements LessonTarget.Opener {
    private final Activity host;
    private final JSONArray catalogue;

    VideoLinks(Activity host) {
        this.host = host;
        JSONArray data;
        try (InputStream input = host.getAssets().open("data/videos.json");
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[4096];
            int len;
            while ((len = input.read(buf)) != -1) out.write(buf, 0, len);
            data = new JSONArray(out.toString("UTF-8"));
        } catch (Exception ex) { data = new JSONArray(); }
        catalogue = data;
    }

    /** Called with validated indices from the local study bridge. */
    LessonTarget target(int lesson, int chapter) {
        if (lesson < 1 || lesson > catalogue.length() || chapter < 0) return null;
        JSONObject row = catalogue.optJSONObject(lesson - 1);
        JSONArray list = row == null ? null : row.optJSONArray("chapters");
        JSONArray part = list == null ? null : list.optJSONArray(chapter);
        if (part == null) return null;
        return LessonTarget.valid(row.optString("id", ""), part.optInt(0, -1), row.optInt("duration", 0));
    }

    private static Intent view(String url) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE);
    }
    private boolean start(Intent intent) {
        try {
            host.startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException ex) {
            return false;
        }
    }
    @Override public boolean open(String url, String pkg) {
        return start(view(url).setPackage(pkg));
    }

    private static String packageName(ResolveInfo info) {
        if (info == null || info.activityInfo == null || !info.activityInfo.exported) return null;
        String name = info.activityInfo.packageName;
        return "android".equals(name) || LessonTarget.YOUTUBE.equals(name) ? null : name;
    }
    private Intent browserIntent(String url, String pkg) {
        // Standard Custom Tabs intent protocol. Browsers without support can
        // ignore the optional session extra and handle the normal VIEW action.
        Bundle extra = new Bundle();
        extra.putBinder("android.support.customtabs.extra.SESSION", null);
        return view(url).setPackage(pkg).putExtras(extra);
    }
    @Override public boolean browser(String url) {
        // Resolve a generic HTTPS handler locally. Resolving the watch URL itself
        // can select YouTube even when the learner expressly chose Browser.
        PackageManager pm = host.getPackageManager();
        Intent generic = view("https://example.invalid/");
        LinkedHashSet<String> names = new LinkedHashSet<>();
        String preferred;
        try {
            preferred = packageName(pm.resolveActivity(generic, PackageManager.MATCH_DEFAULT_ONLY));
            for (ResolveInfo info : pm.queryIntentActivities(generic, PackageManager.MATCH_DEFAULT_ONLY)) {
                String name = packageName(info);
                if (name != null) names.add(name);
            }
        } catch (SecurityException ex) { return false; }
        if (preferred != null && names.remove(preferred) && start(browserIntent(url, preferred))) return true;
        if (names.isEmpty()) return false;
        if (names.size() == 1) return start(browserIntent(url, names.iterator().next()));
        ArrayList<Intent> tabs = new ArrayList<>();
        for (String name : names) tabs.add(browserIntent(url, name));
        Intent chooser = Intent.createChooser(tabs.remove(0), "Choose a browser");
        chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, tabs.toArray(new Intent[0]));
        return start(chooser);
    }
}
