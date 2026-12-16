using System.Collections;
using UnityEngine;
using UnityEngine.UI;

public class ClimaxRitualManager : MonoBehaviour
{
    public static ClimaxRitualManager Instance;
    public GameObject sindoorChakraVisual, placedDiyaVisual, chandrikaObject;
    public ParticleSystem gangajalSplashVFX, goldenShockwaveVFX;
    public Animator mainExitDoorsAnimator;
    public Light directionalSunlight;
    public AudioSource ritualAudioSource;
    public AudioClip sindoorDrawClip, waterSprinkleClip, sanskritMantraVO, banishExplosionClip, dawnBirdsClip;
    public Text subtitleText;
    private int ritualStep = 0;

    void Awake() => Instance = this;

    public void AdvanceRitualStep()
    {
        if (!InventorySystem.Instance.HasAll4SacredItems()) { ShowSubtitle("Collect all 4 Puja Samagri first!"); return; }
        if (ritualStep == 0)
        {
            ritualStep = 1;
            if (sindoorChakraVisual != null) sindoorChakraVisual.SetActive(true);
            if (ritualAudioSource && sindoorDrawClip) ritualAudioSource.PlayOneShot(sindoorDrawClip);
            if (ChandrikaAI.Instance != null)
            {
                ChandrikaAI.Instance.isChakraActive = true;
                ChandrikaAI.Instance.chakraCenter = transform.position;
            }
            Invoke(nameof(DisableChakraProtection), 15f);
            ShowSubtitle("Step 1/4: Suraksha Chakra drawn! Place Diya [E]");
        }
        else if (ritualStep == 1)
        {
            if (!LightSourceManager.Instance.isDiyaLit) { ShowSubtitle("Light the Diya first [R]!"); return; }
            ritualStep = 2;
            if (placedDiyaVisual != null) placedDiyaVisual.SetActive(true);
            ShowSubtitle("Step 2/4: Sacred Flame placed! Sprinkle Gangajal [E]");
        }
        else if (ritualStep == 2)
        {
            ritualStep = 3;
            if (gangajalSplashVFX != null) gangajalSplashVFX.Play();
            if (ritualAudioSource && waterSprinkleClip) ritualAudioSource.PlayOneShot(waterSprinkleClip);
            ShowSubtitle("Step 3/4: Threshold purified! Chant Bhojpatra Mantra [E]");
        }
        else if (ritualStep == 3)
        {
            ritualStep = 4;
            StartCoroutine(ExecuteFinalBanishingSequence());
        }
    }

    void DisableChakraProtection() { if (ritualStep < 4 && ChandrikaAI.Instance != null) ChandrikaAI.Instance.isChakraActive = false; }

    IEnumerator ExecuteFinalBanishingSequence()
    {
        ShowSubtitle("ॐ ह्रीं क्लीं अघोर-बाधा-विनाशाय, पिशाच-प्रेत-बन्धन-मोचनाय, अग्नि-जल-तेजसा शान्तिं कुरु कुरु स्वाहा ॥");
        if (ritualAudioSource && sanskritMantraVO) ritualAudioSource.PlayOneShot(sanskritMantraVO);
        yield return new WaitForSeconds(6.0f);
        if (goldenShockwaveVFX != null) goldenShockwaveVFX.Play();
        if (ritualAudioSource && banishExplosionClip) ritualAudioSource.PlayOneShot(banishExplosionClip);
        ShowSubtitle("Chandrika: Dhanyawaad... mujhe mukti mil gayi...");
        yield return new WaitForSeconds(2.5f);
        if (chandrikaObject != null) chandrikaObject.SetActive(false);
        if (directionalSunlight != null) directionalSunlight.intensity = 2.2f;
        RenderSettings.ambientLight = new Color(0.75f, 0.72f, 0.65f);
        if (mainExitDoorsAnimator != null) mainExitDoorsAnimator.SetTrigger("Open");
        if (ritualAudioSource && dawnBirdsClip) ritualAudioSource.PlayOneShot(dawnBirdsClip);
        ShowSubtitle("Aarav: Subah ho gayi... Haveli ka shraap toot chuka hai.");
    }

    void ShowSubtitle(string msg) { if (subtitleText != null) subtitleText.text = msg; }
}