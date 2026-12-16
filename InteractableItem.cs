using UnityEngine;

public class InteractableItem : MonoBehaviour
{
    public enum InteractionType { PickupItem, LockedDoor, HidingSpot, RitualThreshold }
    public InteractionType type = InteractionType.PickupItem;
    public string interactionPrompt = "Pick up Item";
    public HaveliItemID itemID;
    public HaveliItemID requiredKeyID = HaveliItemID.Item_Key;
    public Animator targetAnimator;
    public AudioSource audioSource;
    public AudioClip interactClip;

    public void Interact()
    {
        switch (type)
        {
            case InteractionType.PickupItem:
                InventorySystem.Instance.AddItem(itemID);
                if (audioSource && interactClip) AudioSource.PlayClipAtPoint(interactClip, transform.position);
                Destroy(gameObject);
                break;
            case InteractionType.LockedDoor:
                if (requiredKeyID == HaveliItemID.None || InventorySystem.Instance.HasItem(requiredKeyID))
                {
                    if (targetAnimator != null) targetAnimator.SetTrigger("Open");
                    else gameObject.SetActive(false);
                    if (audioSource && interactClip) audioSource.PlayOneShot(interactClip);
                    interactionPrompt = "Opened";
                }
                else interactionPrompt = "Locked! Need Purani Chabi";
                break;
            case InteractionType.HidingSpot:
                PlayerController player = FindObjectOfType<PlayerController>();
                if (player != null)
                {
                    player.IsHiding = !player.IsHiding;
                    interactionPrompt = player.IsHiding ? "Exit Hiding Spot" : "Hide Inside";
                }
                break;
            case InteractionType.RitualThreshold:
                ClimaxRitualManager.Instance?.AdvanceRitualStep();
                break;
        }
    }
}