using UnityEngine;
using UnityEditor;
using UnityEditor.SceneManagement;

[InitializeOnLoad]
public class AutoSetupOnFirstOpen
{
    static AutoSetupOnFirstOpen()
    {
        EditorApplication.delayCall += () =>
        {
            if (GameObject.Find("The_Haveli_Of_Bhangarh_World") == null && !SessionState.GetBool("HaveliBuilt", false))
            {
                SessionState.SetBool("HaveliBuilt", true);
                HaveliAutoBuilder.BuildHaveliScene();
            }
        };
    }
}
