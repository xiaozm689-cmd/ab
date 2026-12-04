using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    Camera cam;
    Vector2 lastPointer;
    float cameraYaw = 35f;
    float cameraPitch = 48f;
    float cameraDistance = 11f;

    void Start()
    {
        Application.targetFrameRate = 60;
        BuildGround();
        SetupCamera();
        SetupLight();
    }

    void BuildGround()
    {
        var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
        ground.name = "Ground";
        ground.transform.position = Vector3.zero;
        ground.transform.localScale = new Vector3(2f, 1f, 2f);
        var renderer = ground.GetComponent<Renderer>();
        renderer.material.color = new Color(0.72f, 0.72f, 0.72f);
    }

    void SetupCamera()
    {
        cam = Camera.main;
        if (cam == null) cam = FindObjectOfType<Camera>();
        if (cam == null)
        {
            var go = new GameObject("Main Camera");
            go.tag = "MainCamera";
            cam = go.AddComponent<Camera>();
        }
        cam.fieldOfView = 42f;
        cam.nearClipPlane = 0.1f;
        cam.farClipPlane = 100f;
        UpdateCamera();
    }

    void SetupLight()
    {
        var go = new GameObject("Directional Light");
        go.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
        var light = go.AddComponent<Light>();
        light.type = LightType.Directional;
        light.intensity = 1.25f;
    }

    void UpdateCamera()
    {
        if (cam == null) return;
        float yaw = cameraYaw * Mathf.Deg2Rad;
        float pitch = cameraPitch * Mathf.Deg2Rad;
        Vector3 direction = new Vector3(
            Mathf.Sin(yaw) * Mathf.Cos(pitch),
            Mathf.Sin(pitch),
            Mathf.Cos(yaw) * Mathf.Cos(pitch)
        );
        cam.transform.position = direction * cameraDistance;
        cam.transform.LookAt(Vector3.zero);
    }

    void Update()
    {
        if (Input.touchCount > 0)
        {
            Touch touch = Input.GetTouch(0);
            HandlePointer(touch.position,
                touch.phase == TouchPhase.Began,
                touch.phase == TouchPhase.Moved,
                touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled);
        }
        else
        {
            HandlePointer(Input.mousePosition,
                Input.GetMouseButtonDown(0),
                Input.GetMouseButton(0),
                Input.GetMouseButtonUp(0));
        }
    }

    void HandlePointer(Vector2 position, bool down, bool held, bool up)
    {
        if (down) lastPointer = position;

        if (held)
        {
            Vector2 delta = position - lastPointer;
            cameraYaw += delta.x * 0.35f;
            cameraPitch = Mathf.Clamp(cameraPitch - delta.y * 0.25f, 15f, 80f);
            UpdateCamera();
            lastPointer = position;
        }
    }
}
