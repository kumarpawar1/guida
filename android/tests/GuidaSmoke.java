/* Android instrumentation for a disposable emulator with a fresh Guida installation.
   SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb.tests;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import android.util.Xml;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.io.File;
import java.io.FileInputStream;
import org.json.JSONObject;
import org.xmlpull.v1.XmlPullParser;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.ArrayBlockingQueue;

public final class GuidaSmoke extends Instrumentation {
    private static final String APP = "org.guida.patenteb.community";
    private Activity activity;
    private WebView web;
    private String phase;

    @Override public void onCreate(Bundle params) {
        super.onCreate(params);
        phase = params == null ? null : params.getString("phase");
        start();
    }
    private WebView findWebView(View root) {
        if (root instanceof WebView) return (WebView) root;
        if (root instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) root;
            for (int i = 0; i < group.getChildCount(); ++i) {
                WebView hit = findWebView(group.getChildAt(i));
                if (hit != null) return hit;
            }
        }
        return null;
    }
    private String eval(String js) throws Exception {
        ArrayBlockingQueue<String> q = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> web.evaluateJavascript(js, answer -> q.offer(answer == null ? "null" : answer)));
        String result = q.poll(120, TimeUnit.SECONDS);
        if (result == null) throw new Exception("WebView response timeout");
        return result;
    }
    private void check(String why, String test) throws Exception {
        if (!"true".equals(eval("!!("+test+")"))) throw new Exception(why+": "+eval("document.body.innerText.slice(0,200)"));
        Log.i("GuidaSmoke", "PASS " + why);
    }
    private void tap(String key) throws Exception {
        if (!"true".equals(eval("(()=>{let b=document.querySelector('[data-act=\""+key+"\"]');if(!b)return false;b.click();return true})()")))
            throw new Exception("Missing button " + key);
    }
    // Only the fresh synthetic emulator's own file: bypass the in-memory prefs cache.
    private void checkDurableExam() throws Exception {
        File file = new File(getTargetContext().getApplicationInfo().dataDir, "shared_prefs/Guida.xml");
        XmlPullParser parser = Xml.newPullParser();
        try (FileInputStream input = new FileInputStream(file)) {
            parser.setInput(input, "UTF-8");
            for (int type=parser.getEventType(); type!=XmlPullParser.END_DOCUMENT; type=parser.next()) {
                if (type==XmlPullParser.START_TAG && "string".equals(parser.getName()) && "progress".equals(parser.getAttributeValue(null,"name"))) {
                    JSONObject exam=new JSONObject(parser.nextText()).getJSONObject("exam");
                    String first=exam.getJSONArray("ids").getString(0);
                    JSONObject flags=exam.getJSONObject("flags"), answers=exam.getJSONObject("answers");
                    if (exam.getInt("i")!=1 || flags.length()!=1 || answers.length()!=1 || !flags.getBoolean(first) || !answers.getBoolean(first))
                        throw new Exception("Acknowledged mock snapshot did not reach disk");
                    Log.i("GuidaSmoke","PASS acknowledged mock snapshot on disk");
                    return;
                }
            }
        }
        throw new Exception("Missing durable study snapshot");
    }
    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            Log.i("GuidaSmoke","Starting " + phase);
            Intent launch = new Intent(Intent.ACTION_MAIN).setClassName(APP,"org.guida.patenteb.MainActivity");
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity = startActivitySync(launch);
            runOnMainSync(() -> web = findWebView(activity.getWindow().getDecorView()));
            if (web == null) throw new Exception("Missing study view");
            for (int i=0; i<180; i++) {
                String ready = eval("!!document.querySelector('#app .question, #app .reader, #app .columns') || document.body?.innerText.includes('Unable to load') || (typeof S!=='undefined' && S && S.exam && document.querySelector('#timer'))");
                if ("true".equals(ready)) break;
                Thread.sleep(1000);
            }
            check("local study content","all.length===7070 && all.filter(n=>bank[n].official).length===7020 && words.length===6214 && lessons.length===25 && DRIVE_CARDS.length===105");
            if ("journey".equals(phase)) {
                check("study data retained","S.scores['80004'].seen>=1 && S.stars['80004']");
                tap("nav:5");check("licence journey","page===5 && document.querySelectorAll('.jnode').length===19");
                tap("journey:to-profile");
                eval("Object.entries({age:'yes',nation:'other',res:'reg',stay:'long',place:'MI',city:'Milano',lic:'none',gear:'manual',medical:'ordinary',support:'no'}).forEach(([k,v])=>document.getElementById('j-'+k).value=v)");
                tap("journey:profile");tap("journey:done-1");
                check("Android KeyStore save and read","JSON.parse(GuidaAndroid.getJourney()).s.done[1] && !GuidaAndroid.getProgress().includes('Milano')");
                tap("journey:to-docs");tap("journey:doc-permit");tap("journey:lang-1");
                check("documents","document.body.innerText.includes('Permesso o carta') && JSON.parse(GuidaAndroid.getJourney()).s.docs.permit");
                tap("journey:to-form");check("form","!!document.querySelector('.journey a[href*=TT2112]') && !document.getElementById('j-f-office')");
                tap("journey:back");tap("journey:home");
                for(String screen:new String[]{"pay","services","driving","costs","help"}) {
                    tap("journey:to-"+screen);check("responsive "+screen,"document.querySelector('.jc') && document.documentElement.scrollWidth <= innerWidth+1");tap("journey:home"); }
                tap("journey:lang-0");tap("nav:0");
            } else if ("reopen".equals(phase)) {
                tap("nav:5");
                check("vault retained","JSON.parse(GuidaAndroid.getJourney()).s.docs.permit && document.querySelector('.jhero').innerText.includes('Milano')");
                tap("journey:to-info");tap("journey:erase");tap("journey:confirm");
                check("separate local deletion","GuidaAndroid.getJourney()==='' && S.stars['80004']");
            } else if ("visuals".equals(phase)) {
                tap("nav:1"); tap("learnTab:0");
                check("diagram gallery","document.querySelectorAll('.vx-pick').length===6");
                eval("document.querySelector('.vx-pick').click()");
                check("five parts of a road","document.querySelectorAll('.vx-pin').length===5 && document.querySelector('.vx svg')");
                eval("document.querySelectorAll('.vx-pin')[2].click()");
                check("shoulder selected","document.querySelectorAll('.vx-pin')[2].getAttribute('aria-pressed')==='true'");
                eval("document.querySelector('.vx-toggle').click()");
                check("labels hidden","document.querySelector('.vx-ask') && !document.querySelector('.vx-key')");
                tap("learnTab:0");
                eval("document.querySelectorAll('.vx-pick')[1].click()");
                check("stopping controls","document.querySelectorAll('.vx-settings select').length===3");
                eval("document.querySelector('.vx-play').click()");
                check("motion", "document.querySelector('.vx-play .i-pause')");
                tap("nav:0");
            } else if ("videos".equals(phase)) {
                tap("nav:1"); tap("learnTab:4");
                check("31 course videos", "document.querySelectorAll('.vid-row').length===31");
                // Capture and block the outgoing intent even on an AOSP device
                // without the YouTube app. Do not fetch a video in this test.
                ArrayBlockingQueue<Intent> outgoing = new ArrayBlockingQueue<>(2);
                ActivityMonitor monitor = new ActivityMonitor() {
                    @Override public ActivityResult onStartActivity(Intent intent) {
                        if (!Intent.ACTION_VIEW.equals(intent.getAction())) return null;
                        outgoing.offer(intent);
                        return new ActivityResult(Activity.RESULT_CANCELED, null);
                    }
                };
                addMonitor(monitor);
                try {
                    tap("vidMode:youtube");
                    tap("watch:100"); tap("watch:102");
                    for (String time : new String[]{"0s","453s"}) {
                        Intent sent = outgoing.poll(15,TimeUnit.SECONDS);
                        if (sent == null || !"com.google.android.youtube".equals(sent.getPackage()) ||
                            !("https://www.youtube.com/watch?v=Nr2c-U2U1bo&t="+time).equals(sent.getDataString()))
                            throw new Exception("Wrong external chapter intent");
                    }
                } finally { removeMonitor(monitor); }
                check("chapter selected", "currentCue===102 && !document.querySelector('#cinema').hidden && videoURL(currentCue).endsWith('t=453s')");
                check("local chapter controls", "!document.querySelector('iframe,dialog[open]') && document.querySelector('#cinema .vid-close') && document.querySelector('.vid-part.is-current') && document.querySelector('[data-act=vidBrowser]')");
                ArrayBlockingQueue<Boolean> panes = new ArrayBlockingQueue<>(1);
                runOnMainSync(() -> {
                    ViewGroup parent = (ViewGroup) web.getParent();
                    panes.offer(parent.getChildCount() == 1 && parent.getChildAt(0) == web
                        && web.getSettings().getBlockNetworkLoads());
                });
                if (!Boolean.TRUE.equals(panes.poll(15,TimeUnit.SECONDS))) throw new Exception("Unexpected media pane");
                tap("vidDone");
                check("return to course", "guidaBack() && currentCue===0 && S.video.watched[1] && S.video.opened[1]===2 && document.querySelector('#cinema').hidden");
            } else if ("coach".equals(phase)) {
                tap("nav:4");
                check("study coach card", "document.querySelector('.coach-card') && coachEvidence().total.total===7020");
                tap("coach:detail");
                check("readiness caveat", "document.querySelector('#modal').innerText.includes('not a validated pass prediction')");
                tap("coach:plan");
                check("official-only adaptive revision", "S.mode===3 && S.round.ids.length>0 && S.round.ids.every(n=>bank[n].official)");
                eval("window.guidaHistoryBefore=S.history.length");
                tap("nav:1");tap("learnTab:5");tap("coach:scenes");tap("scene:0");tap("sceneAnswer:0-1");
                check("scenario feedback separated from official mock", "document.querySelector('#modal').innerText.includes('Correct') && S.scenes.junction.correct===1 && S.history.length===window.guidaHistoryBefore");
                check("scenario saved in native study store", "JSON.parse(GuidaAndroid.getProgress()).scenes.junction.correct===1");
                check("secure local WebView", "window.isSecureContext && crypto.subtle");
                eval("window.guidaCryptoTest='pending'; (async()=>{try{const raw=JSON.parse(await GuidaCoach.seal(S,'Synthetic emulator passphrase'));const restored=await GuidaCoach.open(raw,'Synthetic emulator passphrase');let refused=false;try{await GuidaCoach.open(raw,'Incorrect synthetic passphrase')}catch(e){refused=true}window.guidaCryptoTest=(refused&&restored.scenes.junction.correct===1)?'pass':'bad'}catch(e){window.guidaCryptoTest='error'}})();true");
                for(int i=0;i<60;i++){
                    if(!"\"pending\"".equals(eval("window.guidaCryptoTest")))break;
                    Thread.sleep(1000);
                }
                check("encrypted native study round trip and password rejection", "window.guidaCryptoTest==='pass'");
                tap("close");tap("nav:0");
            } else if ("coachRestore".equals(phase)) {
                check("scenario and previous study survive restart", "S.scenes.junction.correct===1 && S.stars['80004'] && S.history.length>=1");
                tap("nav:4");
                // Only one answer was submitted in the synthetic 30-question mock. Blank answers
                // count as errors, but must not inflate independently practised coverage.
                check("coach uses retained official evidence", "document.querySelector('.coach-card') && coachEvidence().total.total===7020 && coachEvidence().total.seen===1 && coachEvidence().recent.length===1 && coachEvidence().distinct===30 && coachEvidence().recent[0].errors>=29");
            } else if ("restore".equals(phase)) {
                check("restored attempt after process restart", "document.querySelector('#feedback') && S.scores['80004'].seen===1 && S.stars['80004']");
                tap("nav:3"); tap("begin");
                check("fresh timed mock in Italian","S.exam.ids.length===30 && S.exam.ids.every(n=>bank[n].official) && document.querySelector('#timer') && !document.querySelector('.english')");
                tap("flag");tap("examAnswer:1");tap("examGo:1");
                check("exam writes through to Android storage", "(()=>{const e=JSON.parse(GuidaAndroid.getProgress()).exam;return storageOK && e.i===1 && e.flags[e.ids[0]]===true && e.answers[e.ids[0]]===true && Object.keys(e.flags).length===1 && Object.keys(e.answers).length===1})()");
                checkDurableExam();
            } else if ("exam".equals(phase)) {
                check("restored timed mock","S.exam && S.exam.i===1 && S.exam.flags[S.exam.ids[0]]===true && S.exam.answers[S.exam.ids[0]]===true && Object.keys(S.exam.flags).length===1 && Object.keys(S.exam.answers).length===1 && document.body.innerText.includes('Domanda 2 di 30')");
                tap("submit");tap("finish");
                check("exam scoring and daily activity", "!S.exam && S.history[0].ids.length===30 && S.scores[S.history[0].ids[0]].seen>=1");
                tap("nav:0"); tap("settings");
                check("native backup actions", "document.querySelector('#modal [data-act=export]') && document.querySelector('#modal [data-act=importBackup]')");
                check("Android back closes dialog", "guidaBack()===true && !document.querySelector('#modal').open");
            } else if ("smoke".equals(phase)) {
                check("fresh test device", "Object.keys(S.scores).length===0 && S.round.ids[0]==='18924'");
                check("two languages and sign", "document.querySelector('.italian') && document.querySelector('.english') && document.querySelector('.art img, .art svg')");
                check("mobile layout", "document.documentElement.scrollWidth <= innerWidth+1");
                eval("newRound('mix',['80004']);render()");
                tap("bookmark:80004");tap("answer:1");
                check("real answer stored", "document.querySelector('#feedback') && JSON.parse(GuidaAndroid.getProgress()).scores['80004'].correct===1");
                check("bilingual feedback","document.querySelector('#feedback [lang=it]') && document.querySelector('#feedback .reason')");
                tap("rule:80004");check("paired lesson","document.querySelector('.reader .paragraph p[lang=it]') && document.querySelector('.reader .paragraph p + p')");
                check("custom back action", "guidaBack() && topicId===-1");
                tap("nav:0");
            } else {
                throw new IllegalArgumentException("Invalid phase");
            }
            result.putString("stream","Guida "+phase+" PASS");
            Log.i("GuidaSmoke","ALL PASSED " + phase);
            finish(Activity.RESULT_OK,result);
        } catch(Throwable ex) {
            Log.e("GuidaSmoke","Test failed",ex);
            result.putString("stream","Guida test failed: "+ex);
            finish(Activity.RESULT_CANCELED,result);
        }
    }
}
