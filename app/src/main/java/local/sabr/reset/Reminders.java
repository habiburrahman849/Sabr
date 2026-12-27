package local.sabr.reset;

import android.app.*;
import android.content.*;
import java.time.*;
import org.json.JSONObject;

// One inexact alarm per reminder. Recompute local time after reboot or clock changes.
public class Reminders extends BroadcastReceiver {
    static final String[] kinds={"Motivation","Streak","Check-in","Milestones"};
    static final String[] lines={"One small choice is enough to begin.","Give yourself a quiet minute.",
        "Pause and notice how today felt.","A new milestone is waiting for you."};
    static final String CHANNEL="daily";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("private",0);}
    static void schedule(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Gentle reminders",3));
        AlarmManager am=c.getSystemService(AlarmManager.class);
        try {
            JSONObject timers=new JSONObject(prefs(c).getString("timers","{}"));
            for(int i=0;i<kinds.length;i++){
                PendingIntent p=PendingIntent.getBroadcast(c,i,new Intent(c,Reminders.class)
                    .setAction(kinds[i]),PendingIntent.FLAG_IMMUTABLE);
                am.cancel(p);
                JSONObject t=timers.optJSONObject(kinds[i]);
                if(prefs(c).getBoolean("restricted",false) || t==null || t.optString("freq").equals("Off")) continue;
                ZonedDateTime now=ZonedDateTime.now();
                ZonedDateTime next=now.with(LocalTime.parse(t.getString("time")));
                while(!next.isAfter(now) || !matches(t.getString("freq"),next.getDayOfWeek().getValue()))
                    next=next.plusDays(1);
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.toInstant().toEpochMilli(),p);
            }
        }catch(Exception ignored){}
    }
    static boolean matches(String f,int day){
        return f.equals("Daily") || (f.equals("Weekdays") && day<=5) ||
            (f.equals("Weekly") && day==1);
    }
    @Override public void onReceive(Context c,Intent intent){
        schedule(c);
        for(int i=0;i<kinds.length;i++) if(kinds[i].equals(intent.getAction())){
            NotificationManager nm=c.getSystemService(NotificationManager.class);
            if(!nm.areNotificationsEnabled()) return;
            SharedPreferences sp=prefs(c);
            String badge="";
            try {
                if(sp.getBoolean("restricted",false))return;
                JSONObject d=new JSONObject(Vault.open(sp.getString("recordsV2",sp.getString("data",""))));
                JSONObject timer=d.getJSONObject("timers").getJSONObject(kinds[i]);
                if(!matches(timer.getString("freq"),LocalDate.now().getDayOfWeek().getValue()))return;
                if(i==3){
                    badge=d.optString("badge");
                    if(badge.isEmpty() || badge.equals(sp.getString("seen",""))) return;
                }
            }catch(Exception e){return;}
            PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,Main.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
            Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.sun)
                .setContentTitle("Sabr").setContentText(lines[i]).setVisibility(Notification.VISIBILITY_SECRET)
                .setContentIntent(open).setAutoCancel(true).build();
            nm.notify(i,n);
            if(i==3) sp.edit().putString("seen",badge).apply();
        }
    }
}
