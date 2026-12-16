using UnityEngine;
using UnityEngine.UI;

public class LightSourceManager : MonoBehaviour
{
    public static LightSourceManager Instance;
    public Light flashlightSpot;
    public float flashlightBattery = 100f, batteryDrainRate = 1.2f;
    public bool flashlightPermanentlyDead = false;
    private bool flashlightOn = true;
    public GameObject diyaHandModel;
    public Light diyaPointLight;
    public bool hasDiya = false, isDiyaLit = false;
    public int matchsticksCount = 3;
    public Slider lightMeterUI;
    public AudioSource sfxSource;
    public AudioClip clickClip, flashlightDieClip, matchStrikeClip, windBlowOutClip;

    void Awake() => Instance = this;

    void Update()
    {
        if (Input.GetKeyDown(KeyCode.F) && !flashlightPermanentlyDead && flashlightSpot != null)
        {
            flashlightOn = !flashlightOn;
            flashlightSpot.enabled = flashlightOn && flashlightBattery > 0;
            if (sfxSource && clickClip) sfxSource.PlayOneShot(clickClip);
        }
        if (Input.GetKeyDown(KeyCode.R) && hasDiya && !isDiyaLit) TryLightDiya();

        if (!flashlightPermanentlyDead && flashlightOn && flashlightSpot != null)
        {
            flashlightBattery -= batteryDrainRate * Time.deltaTime;
            if (lightMeterUI != null) lightMeterUI.value = flashlightBattery / 100f;
            if (flashlightBattery < 20f && flashlightBattery > 0f) flashlightSpot.intensity = Random.Range(0.2f, 2.5f);
            else if (flashlightBattery <= 0f) KillFlashlightPermanently();
        }
        if (isDiyaLit && diyaPointLight != null)
            diyaPointLight.intensity = 2.2f + Mathf.PerlinNoise(Time.time * 8f, 0f) * 0.6f;
    }

    public void KillFlashlightPermanently()
    {
        if (flashlightPermanentlyDead) return;
        flashlightPermanentlyDead = true;
        flashlightBattery = 0f;
        flashlightOn = false;
        if (flashlightSpot != null) flashlightSpot.enabled = false;
        if (sfxSource && flashlightDieClip) sfxSource.PlayOneShot(flashlightDieClip);
    }

    public void EquipDiya() { hasDiya = true; if (diyaHandModel != null) diyaHandModel.SetActive(true); }

    public void TryLightDiya()
    {
        if (matchsticksCount > 0)
        {
            matchsticksCount--;
            isDiyaLit = true;
            if (diyaPointLight != null) diyaPointLight.enabled = true;
            if (sfxSource && matchStrikeClip) sfxSource.PlayOneShot(matchStrikeClip);
        }
    }

    public void ExtinguishDiyaByWind()
    {
        if (!isDiyaLit) return;
        isDiyaLit = false;
        if (diyaPointLight != null) diyaPointLight.enabled = false;
        if (sfxSource && windBlowOutClip) sfxSource.PlayOneShot(windBlowOutClip);
    }
}