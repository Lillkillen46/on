package se.claudeisland.phone

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/** "Hitta telefonen": ringer högt i 30 sekunder med larmljudet (hörs även på ljudlöst), vibrerar, och visar en Stoppa-notis. */
object Ringer {
    private var player: MediaPlayer? = null
    private var oldVol = -1
    private val main = Handler(Looper.getMainLooper())
    private const val NID = 4711

    fun start(c: Context) = main.post {
        if (player != null) return@post
        val am = c.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        oldVol = am.getStreamVolume(AudioManager.STREAM_ALARM)
        try { am.setStreamVolume(AudioManager.STREAM_ALARM, am.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0) } catch (e: Exception) { }
        val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        player = try {
            MediaPlayer().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                setDataSource(c, uri); isLooping = true; prepare(); start()
            }
        } catch (e: Exception) { null }
        vib(c)?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 700, 400), 0))
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("ring", "Hitta telefonen", NotificationManager.IMPORTANCE_HIGH))
        val stop = PendingIntent.getBroadcast(c, 0, Intent(c, StopRing::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(c, "ring").setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("Datorn letar efter telefonen 📳")
            .setContentText("Tryck för att sluta ringa").setContentIntent(stop).setDeleteIntent(stop).setOngoing(true)
            .addAction(Notification.Action.Builder(null, "Stoppa", stop).build()).build()
        try { nm.notify(NID, n) } catch (e: SecurityException) { }
        main.postDelayed({ stop(c) }, 30000)
    }

    fun stop(c: Context) = main.post {
        main.removeCallbacksAndMessages(null)
        player?.let { try { it.stop(); it.release() } catch (e: Exception) { } }; player = null
        vib(c)?.cancel()
        if (oldVol >= 0) { try { (c.getSystemService(Context.AUDIO_SERVICE) as AudioManager).setStreamVolume(AudioManager.STREAM_ALARM, oldVol, 0) } catch (e: Exception) { }; oldVol = -1 }
        c.getSystemService(NotificationManager::class.java).cancel(NID)
    }

    @Suppress("DEPRECATION")
    private fun vib(c: Context): Vibrator? = if (Build.VERSION.SDK_INT >= 31) (c.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator else c.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
}

class StopRing : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = Ringer.stop(c.applicationContext).let { }
}
