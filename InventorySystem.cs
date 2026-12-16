using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

public enum HaveliItemID { None, Item_Sindoor, Item_Diya, Item_HolyWater, Item_Scroll, Item_Key, Item_Matchbox, Item_Diary, Item_Anklets }

public class InventorySystem : MonoBehaviour
{
    public static InventorySystem Instance;
    public HashSet<HaveliItemID> collectedItems = new HashSet<HaveliItemID>();
    public Camera playerCamera;
    public float interactRange = 3.2f;
    public Text promptText;
    public GameObject diaryPanelUI;

    void Awake() => Instance = this;

    void Update()
    {
        if (diaryPanelUI != null && diaryPanelUI.activeSelf && Input.GetKeyDown(KeyCode.Escape))
        {
            diaryPanelUI.SetActive(false);
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }
        if (playerCamera == null) return;
        Ray ray = new Ray(playerCamera.transform.position, playerCamera.transform.forward);
        if (Physics.Raycast(ray, out RaycastHit hit, interactRange))
        {
            InteractableItem interactable = hit.collider.GetComponent<InteractableItem>();
            if (interactable != null)
            {
                if (promptText != null) promptText.text = "[E] " + interactable.interactionPrompt;
                if (Input.GetKeyDown(KeyCode.E)) interactable.Interact();
                return;
            }
        }
        if (promptText != null) promptText.text = "";
    }

    public void AddItem(HaveliItemID item)
    {
        if (item == HaveliItemID.Item_Matchbox) LightSourceManager.Instance.matchsticksCount += 5;
        collectedItems.Add(item);
        if (item == HaveliItemID.Item_Diya) { LightSourceManager.Instance.EquipDiya(); LightSourceManager.Instance.TryLightDiya(); }
        else if (item == HaveliItemID.Item_Diary && diaryPanelUI != null) { diaryPanelUI.SetActive(true); Cursor.lockState = CursorLockMode.None; Cursor.visible = true; }
        else if (item == HaveliItemID.Item_Anklets) ChandrikaAI.Instance?.TriggerChase(transform.position);
    }

    public bool HasItem(HaveliItemID item) => collectedItems.Contains(item);
    public bool HasAll4SacredItems() => HasItem(HaveliItemID.Item_Sindoor) && HasItem(HaveliItemID.Item_Diya) && HasItem(HaveliItemID.Item_HolyWater) && HasItem(HaveliItemID.Item_Scroll);
}