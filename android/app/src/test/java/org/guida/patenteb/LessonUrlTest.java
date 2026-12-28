package org.guida.patenteb;
import org.junit.Test;
import static org.junit.Assert.*;
public class LessonUrlTest {
    @Test public void acceptsOnlyVideoIdentifiersAndValidPositions(){
        assertNotNull(LessonTarget.valid("Nr2c-U2U1bo",453,1855));
        assertNull(LessonTarget.valid("example.com",1,100));
        assertNull(LessonTarget.valid("Nr2c-U2U1bo",-2,1855));
        assertNull(LessonTarget.valid("Nr2c-U2U1bo",2000,1855));
    }
}
