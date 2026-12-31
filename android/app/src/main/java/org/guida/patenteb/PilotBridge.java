/* Guida Android edition. SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;

import android.webkit.JavascriptInterface;
import android.util.Base64;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.IOException;
import java.net.URL;
import java.net.Proxy;
import javax.net.ssl.HttpsURLConnection;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Registered only in the explicitly configured debug pilot, in the blocked local WebView.
 * One bounded HTTPS API request at a time; no arbitrary destination/headers and no persisted keys.
 */
public final class PilotBridge {
    interface Reply { void send(int id,String payload); }
    private final String origin;
    private final Reply reply;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private Request current;
    private boolean closed, foreground;
    private static final class Request {
        final int id;
        volatile HttpsURLConnection connection;
        volatile boolean canceled;
        Request(int id){this.id=id;}
    }
    PilotBridge(String origin,Reply reply){
        if(!PilotPolicy.endpoint(origin))throw new IllegalArgumentException("Invalid sync endpoint");
        this.origin=origin;this.reply=reply;
    }
    @JavascriptInterface public String endpoint(){return origin;}
    @JavascriptInterface public synchronized boolean request(int id,String url,String method,String auth,String invite,String lease,
                                                           String match,String none,String type,String body){
        if(id<=0||closed||!foreground||current!=null)return false;
        if(body!=null&&body.length()>PilotPolicy.LEGACY_LIMIT)return false;
        final int responseLimit=PilotPolicy.limit(origin,url,method,auth,invite,lease,match,none,type,body);
        if(responseLimit==0)return false;
        Request item=new Request(id);current=item;
        worker.execute(()->{
            String encoded=null;
            HttpsURLConnection conn=null;
            try{
                if(item.canceled)throw new IOException();
                // Platform TLS verification; do not install custom trust managers or redirect.
                conn=(HttpsURLConnection)new URL(url).openConnection(Proxy.NO_PROXY);
                item.connection=conn;
                if(item.canceled)throw new IOException();
                conn.setInstanceFollowRedirects(false);
                conn.setUseCaches(false);
                conn.setConnectTimeout(8000);
                conn.setReadTimeout(8000);
                conn.setRequestMethod(method);
                conn.setRequestProperty("Accept-Encoding","identity");
                conn.setRequestProperty("Cache-Control","no-store");
                conn.setRequestProperty("Authorization",auth);
                conn.setRequestProperty("X-Guida-Pilot-Key",invite);
                if(lease!=null&&!lease.isEmpty())conn.setRequestProperty("X-Guida-Upload-Lease",lease);
                if(match!=null&&!match.isEmpty())conn.setRequestProperty("If-Match",match);
                if(none!=null&&!none.isEmpty())conn.setRequestProperty("If-None-Match",none);
                if(type!=null&&!type.isEmpty())conn.setRequestProperty("Content-Type",type);
                if("PUT".equals(method)){
                    byte[] data=body==null?new byte[0]:body.getBytes(StandardCharsets.US_ASCII);
                    conn.setDoOutput(true);conn.setFixedLengthStreamingMode(data.length);
                    try(OutputStream out=conn.getOutputStream()){out.write(data);}
                }
                int status=conn.getResponseCode();
                if(status<200||status>599||(status>=300&&status<400))throw new IOException();
                String text="";
                if(status>=200&&status<300&&status!=204&&status!=205){
                    long length=conn.getContentLengthLong();
                    if(length>responseLimit)status=413;
                    else try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                        long deadline=System.nanoTime()+12_000_000_000L;
                        byte[] bytes=new byte[8192];int n;
                        while((n=in.read(bytes))!=-1){
                            if(item.canceled||System.nanoTime()>deadline)throw new IOException();
                            if(out.size()+n>responseLimit){status=413;break;}
                            out.write(bytes,0,n);
                        }
                        if(status!=413)text=StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(out.toByteArray())).toString();
                    }
                }
                JSONObject result=new JSONObject().put("status",status).put("body",text);
                String etag=conn.getHeaderField("ETag"),retry=conn.getHeaderField("Retry-After");
                if(PilotPolicy.tag(etag))result.put("etag",etag);
                if(PilotPolicy.retryAfter(retry))result.put("retry",retry);
                // Only base64 characters are interpolated into the trusted callback.
                encoded=Base64.encodeToString(result.toString().getBytes(StandardCharsets.UTF_8),Base64.NO_WRAP);
            }catch(Exception ignored){/* Generic transport failure; never log URLs, keys or bodies. */}
            finally{
                if(conn!=null)conn.disconnect();
                synchronized(this){if(current==item)current=null;}
                if(!item.canceled)reply.send(id,encoded);
            }
        });
        return true;
    }
    @JavascriptInterface public void cancel(int id){
        Request item;
        synchronized(this){item=current;if(item==null||id!=item.id)return;item.canceled=true;}
        HttpsURLConnection conn=item.connection;
        if(conn!=null)conn.disconnect();
    }
    synchronized boolean isForeground(){return foreground&&!closed;}
    synchronized void resume(){if(!closed)foreground=true;}
    void pause(){
        Request item;
        synchronized(this){foreground=false;item=current;}
        if(item!=null)cancel(item.id);
    }
    synchronized void close(){
        closed=true;
        if(current!=null){current.canceled=true;HttpsURLConnection conn=current.connection;if(conn!=null)conn.disconnect();}
        worker.shutdownNow();
    }
}
