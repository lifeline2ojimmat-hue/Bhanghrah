using UnityEngine;
using UnityEditor;
using UnityEngine.AI;

public class HaveliAutoBuilder : EditorWindow
{
    [MenuItem("Haveli Of Bhangarh/Build Complete 3D Game Scene")]
    public static void BuildHaveliScene()
    {
        GameObject root = new GameObject("The_Haveli_Of_Bhangarh_World");

        // 1. Floor
        GameObject floor = GameObject.CreatePrimitive(PrimitiveType.Plane);
        floor.name = "Haveli_Stone_Floor";
        floor.transform.SetParent(root.transform);
        floor.transform.localScale = new Vector3(4, 1, 7);
        floor.GetComponent<Renderer>().sharedMaterial.color = new Color(0.15f, 0.12f, 0.1f);
        GameObjectUtility.SetStaticEditorFlags(floor, StaticEditorFlags.NavigationStatic);

        // 2. Walls & Gates
        CreateWall(root.transform, "Wall_West", new Vector3(-18, 3, -5), new Vector3(1, 6, 65));
        CreateWall(root.transform, "Wall_East", new Vector3(18, 3, -5), new Vector3(1, 6, 65));
        CreateWall(root.transform, "Wall_South", new Vector3(0, 3, 27), new Vector3(36, 6, 1));
        CreateWall(root.transform, "Wall_North", new Vector3(0, 3, -37), new Vector3(36, 6, 1));

        GameObject mainGate = CreateWall(root.transform, "Main_Iron_Gate", new Vector3(0, 2.5f, 15), new Vector3(6, 5, 0.5f));
        var gateInteract = mainGate.AddComponent<InteractableItem>();
        gateInteract.type = InteractableItem.InteractionType.LockedDoor;
        gateInteract.interactionPrompt = "Unlock Main Iron Gate (Requires Purani Chabi)";
        gateInteract.requiredKeyID = HaveliItemID.Item_Key;

        // 3. Player (Aarav Verma)
        GameObject playerObj = new GameObject("Player_Aarav");
        playerObj.transform.position = new Vector3(0, 1.0f, 22);
        var cc = playerObj.AddComponent<CharacterController>();
        cc.height = 1.8f;
        var pc = playerObj.AddComponent<PlayerController>();
        var lsm = playerObj.AddComponent<LightSourceManager>();
        var inv = playerObj.AddComponent<InventorySystem>();

        GameObject camHolder = new GameObject("CameraHolder");
        camHolder.transform.SetParent(playerObj.transform);
        camHolder.transform.localPosition = new Vector3(0, 0.7f, 0);
        pc.cameraHolder = camHolder.transform;

        Camera mainCam = Camera.main;
        if (mainCam == null)
        {
            GameObject camObj = new GameObject("Main Camera");
            camObj.tag = "MainCamera";
            mainCam = camObj.AddComponent<Camera>();
        }
        mainCam.transform.SetParent(camHolder.transform);
        mainCam.transform.localPosition = Vector3.zero;
        inv.playerCamera = mainCam;

        // Flashlight & Diya Lights
        GameObject torchObj = new GameObject("Vintage_Torch_Light");
        torchObj.transform.SetParent(mainCam.transform);
        torchObj.transform.localPosition = Vector3.zero;
        Light spot = torchObj.AddComponent<Light>();
        spot.type = LightType.Spot;
        spot.range = 25f;
        spot.spotAngle = 55f;
        spot.intensity = 2.5f;
        lsm.flashlightSpot = spot;

        GameObject diyaLightObj = new GameObject("Peetal_Diya_Light");
        diyaLightObj.transform.SetParent(mainCam.transform);
        diyaLightObj.transform.localPosition = new Vector3(0.3f, -0.2f, 0.5f);
        Light point = diyaLightObj.AddComponent<Light>();
        point.type = LightType.Point;
        point.color = new Color(1f, 0.55f, 0.15f);
        point.range = 12f;
        point.enabled = false;
        lsm.diyaPointLight = point;

        // 4. Spawn Key & 4 Sacred Puja Samagri
        CreatePickup(root.transform, "Purani_Chabi_Key", HaveliItemID.Item_Key, "Pick up Purani Chabi", new Vector3(-4, 0.6f, 18), Color.yellow);
        CreatePickup(root.transform, "Peetal_Ka_Diya", HaveliItemID.Item_Diya, "Pick up Peetal ka Diya", new Vector3(-12, 0.8f, 4), new Color(1f, 0.6f, 0f));
        CreatePickup(root.transform, "Lal_Sindoor", HaveliItemID.Item_Sindoor, "Pick up Lal Sindoor", new Vector3(12, 0.8f, 2), Color.red);
        CreatePickup(root.transform, "Gangajal_Kalash", HaveliItemID.Item_HolyWater, "Pick up Gangajal Kalash", new Vector3(-12, 0.8f, -14), Color.cyan);
        CreatePickup(root.transform, "Prachin_Bhojpatra", HaveliItemID.Item_Scroll, "Pick up Prachin Bhojpatra", new Vector3(12, 0.8f, -14), new Color(0.9f, 0.8f, 0.5f));
        CreatePickup(root.transform, "Pandit_Diary", HaveliItemID.Item_Diary, "Read Pandit Raghunath Diary", new Vector3(10, 0.8f, 6), new Color(0.5f, 0.25f, 0.1f));

        // 5. Hiding Spot (Loha ka Sandook)
        GameObject trunk = GameObject.CreatePrimitive(PrimitiveType.Cube);
        trunk.name = "Loha_Ka_Sandook_HidingSpot";
        trunk.transform.SetParent(root.transform);
        trunk.transform.position = new Vector3(-10, 0.75f, 10);
        trunk.transform.localScale = new Vector3(1.8f, 1.5f, 1.2f);
        var hideItem = trunk.AddComponent<InteractableItem>();
        hideItem.type = InteractableItem.InteractionType.HidingSpot;
        hideItem.interactionPrompt = "Hide inside Loha ka Sandook";

        // 6. Chandrika (Ghost AI)
        GameObject ghost = GameObject.CreatePrimitive(PrimitiveType.Capsule);
        ghost.name = "Chandrika_Ghost";
        ghost.transform.SetParent(root.transform);
        ghost.transform.position = new Vector3(0, 1f, -10);
        ghost.GetComponent<Renderer>().sharedMaterial.color = new Color(0.6f, 0.05f, 0.05f);
        ghost.AddComponent<NavMeshAgent>();
        var ai = ghost.AddComponent<ChandrikaAI>();
        ai.player = playerObj.transform;
        ai.playerController = pc;

        // 7. Climax Ritual Threshold in Main Hall
        GameObject ritualObj = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
        ritualObj.name = "Main_Hall_Ritual_Threshold";
        ritualObj.transform.SetParent(root.transform);
        ritualObj.transform.position = new Vector3(0, 0.1f, -30);
        ritualObj.transform.localScale = new Vector3(3f, 0.1f, 3f);
        var ritualInteract = ritualObj.AddComponent<InteractableItem>();
        ritualInteract.type = InteractableItem.InteractionType.RitualThreshold;
        ritualInteract.interactionPrompt = "Perform 4-Step Banishing Ritual";
        var ritualMgr = ritualObj.AddComponent<ClimaxRitualManager>();
        ritualMgr.chandrikaObject = ghost;

        Selection.activeGameObject = root;
        EditorUtility.DisplayDialog("The Haveli of Bhangarh", "Complete 3D Scene, Player, Chandrika AI, and all Ritual Items built! Next: Window > AI > Navigation > Bake NavMesh.", "OK");
    }

    static GameObject CreateWall(Transform parent, string name, Vector3 pos, Vector3 scale)
    {
        GameObject w = GameObject.CreatePrimitive(PrimitiveType.Cube);
        w.name = name;
        w.transform.SetParent(parent);
        w.transform.position = pos;
        w.transform.localScale = scale;
        GameObjectUtility.SetStaticEditorFlags(w, StaticEditorFlags.NavigationStatic);
        return w;
    }

    static void CreatePickup(Transform parent, string name, HaveliItemID id, string prompt, Vector3 pos, Color col)
    {
        GameObject item = GameObject.CreatePrimitive(PrimitiveType.Sphere);
        item.name = name;
        item.transform.SetParent(parent);
        item.transform.position = pos;
        item.transform.localScale = Vector3.one * 0.45f;
        item.GetComponent<Renderer>().sharedMaterial.color = col;
        var interact = item.AddComponent<InteractableItem>();
        interact.type = InteractableItem.InteractionType.PickupItem;
        interact.itemID = id;
        interact.interactionPrompt = prompt;
    }
}
