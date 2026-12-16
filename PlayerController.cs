using UnityEngine;

[RequireComponent(typeof(CharacterController))]
public class PlayerController : MonoBehaviour
{
    public float walkSpeed = 3.2f, sprintSpeed = 5.5f, crouchSpeed = 1.6f, gravity = -19.62f;
    public float standingHeight = 1.8f, crouchHeight = 1.0f;
    public Transform cameraHolder;
    private float defaultCamY;
    public float mouseSensitivity = 2.0f;
    private float xRotation = 0f;
    public AudioSource footstepSource;
    public AudioClip[] stoneFootsteps;
    private float stepTimer = 0f;
    public bool IsCrouching { get; private set; }
    public bool IsHiding { get; set; }
    private CharacterController controller;
    private Vector3 velocity;

    void Start()
    {
        controller = GetComponent<CharacterController>();
        if (cameraHolder != null) defaultCamY = cameraHolder.localPosition.y;
        Cursor.lockState = CursorLockMode.Locked;
        Cursor.visible = false;
    }

    void Update()
    {
        if (IsHiding) return;
        float mouseX = Input.GetAxis("Mouse X") * mouseSensitivity;
        float mouseY = Input.GetAxis("Mouse Y") * mouseSensitivity;
        xRotation = Mathf.Clamp(xRotation - mouseY, -85f, 85f);
        if (cameraHolder != null) cameraHolder.localRotation = Quaternion.Euler(xRotation, 0f, 0f);
        transform.Rotate(Vector3.up * mouseX);

        if (Input.GetKeyDown(KeyCode.LeftControl) || Input.GetKeyDown(KeyCode.C)) IsCrouching = !IsCrouching;
        controller.height = Mathf.Lerp(controller.height, IsCrouching ? crouchHeight : standingHeight, Time.deltaTime * 10f);
        if (cameraHolder != null)
        {
            Vector3 camPos = cameraHolder.localPosition;
            camPos.y = Mathf.Lerp(camPos.y, IsCrouching ? defaultCamY * 0.55f : defaultCamY, Time.deltaTime * 10f);
            cameraHolder.localPosition = camPos;
        }

        float x = Input.GetAxis("Horizontal");
        float z = Input.GetAxis("Vertical");
        Vector3 move = transform.right * x + transform.forward * z;
        bool isSprinting = Input.GetKey(KeyCode.LeftShift) && !IsCrouching && z > 0;
        float currentSpeed = IsCrouching ? crouchSpeed : (isSprinting ? sprintSpeed : walkSpeed);

        controller.Move(move * currentSpeed * Time.deltaTime);
        if (controller.isGrounded && velocity.y < 0) velocity.y = -2f;
        velocity.y += gravity * Time.deltaTime;
        controller.Move(velocity * Time.deltaTime);

        if (move.magnitude > 0.1f && controller.isGrounded)
        {
            stepTimer -= Time.deltaTime * (isSprinting ? 1.6f : (IsCrouching ? 0.6f : 1.0f));
            if (stepTimer <= 0f)
            {
                if (footstepSource != null && stoneFootsteps != null && stoneFootsteps.Length > 0)
                {
                    footstepSource.volume = IsCrouching ? 0.15f : (isSprinting ? 0.85f : 0.45f);
                    footstepSource.PlayOneShot(stoneFootsteps[Random.Range(0, stoneFootsteps.Length)]);
                }
                ChandrikaAI.Instance?.HearNoise(transform.position, IsCrouching ? 1.5f : (isSprinting ? 14f : 6f));
                stepTimer = 0.55f;
            }
        }
    }
}