/* SPDX-License-Identifier: AGPL-3.0-or-later */
package org.guida.patenteb;
import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.*;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;

final class JourneyStore {
    private static final String ALIAS="guida.licence.v1", PROVIDER="AndroidKeyStore";
    private final SharedPreferences prefs;
    JourneyStore(Context context) { prefs=context.getSharedPreferences("licence-v1", Context.MODE_PRIVATE); }
    private KeyStore store() throws Exception {
        KeyStore ks=KeyStore.getInstance(PROVIDER);
        ks.load(null);
        return ks;
    }
    private SecretKey key(boolean create) throws Exception {
        KeyStore ks=store();
        if (ks.containsAlias(ALIAS)) return (SecretKey)ks.getKey(ALIAS,null);
        if (!create) throw new IllegalStateException();
        KeyGenerator g=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,PROVIDER);
        g.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setKeySize(256)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }
    synchronized String read() {
        try {
            String data=prefs.getString("record",null);
            if (data==null) return "";
            String[] parts=data.split(":");
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Base64.decode(parts[0],Base64.NO_WRAP)));
            return new String(c.doFinal(Base64.decode(parts[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);
        } catch(Exception failure) {return null;}
    }
    synchronized boolean save(String json) {
        if(json==null||json.length()>2000000) return false;
        try {
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE,key(true));
            byte[] data=c.doFinal(json.getBytes(StandardCharsets.UTF_8));
            return prefs.edit().putString("record",Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+
               Base64.encodeToString(data,Base64.NO_WRAP)).commit();
        } catch(Exception failure) {return false;}
    }
    synchronized boolean erase() {
        try {
            KeyStore ks=store();
            if(ks.containsAlias(ALIAS))ks.deleteEntry(ALIAS);
            return prefs.edit().clear().commit();
        } catch(Exception failure) {return false;}
    }
}
