using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    Camera cam;
    Vector2 lastPointer;
    Vector2 lastPanCenter;
    float lastPinchDistance;
    bool wasPanning;
    Vector3 cameraTarget = Vector3.zero;
    float cameraYaw = 35f;
    float cameraPitch = 48f;
    float cameraDistance = 11f;

    void Start()
    {
        Application.targetFrameRate = 60;
        if (GameObject.Find("Ground") == null) BuildGround();
        if (GameObject.Find("Directional Light") == null) SetupLight();
        SetupCamera();
    }

    void BuildGround()
    {
        var ground = new GameObject("Ground");
        var mesh = new Mesh();
        mesh.vertices = new[] {
            new Vector3(-10f, 0f, -10f), new Vector3(-10f, 0f, 10f),
            new Vector3(10f, 0f, 10f), new Vector3(10f, 0f, -10f)
        };
        mesh.triangles = new[] { 0, 1, 2, 0, 2, 3 };
        mesh.RecalculateNormals();
        mesh.RecalculateBounds();
        ground.AddComponent<MeshFilter>().sharedMesh = mesh;
        var renderer = ground.AddComponent<MeshRenderer>();
        var shader = Shader.Find("Unlit/Color");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader != null) {
            var material = new Material(shader);
            material.color = new Color(0.72f, 0.72f, 0.72f, 1f);
            renderer.sharedMaterial = material;
        }
    }

    void SetupCamera()
    {
        cam = Camera.main;
        if (cam == null) cam = FindObjectOfType<Camera>();
        if (cam == null) {
            var go = new GameObject("Main Camera");
            go.tag = "MainCamera";
            cam = go.AddComponent<Camera>();
        }
        cam.enabled = true;
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.backgroundColor = new Color(0.96f, 0.95f, 0.91f, 1f);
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
        cam.transform.position = cameraTarget + direction * cameraDistance;
        cam.transform.LookAt(cameraTarget);
    }

    void PanCamera(Vector2 delta)
    {
        if (cam == null) return;
        Vector3 right = cam.transform.right;
        right.y = 0f;
        right.Normalize();
        Vector3 forward = cam.transform.forward;
        forward.y = 0f;
        forward.Normalize();
        float scale = cameraDistance * 0.0015f;
        // Two-finger translation moves the view horizontally and forward/backward.
        cameraTarget += (-right * delta.x - forward * delta.y) * scale;
        UpdateCamera();
    }

    void Update()
    {
        if (Input.touchCount >= 2) {
            Touch a = Input.GetTouch(0);
            Touch b = Input.GetTouch(1);
            Vector2 center = (a.position + b.position) * 0.5f;
            if (!wasPanning || a.phase == TouchPhase.Began || b.phase == TouchPhase.Began) {
                lastPanCenter = center;
                lastPinchDistance = Vector2.Distance(a.position, b.position);
                wasPanning = true;
            } else {
                PanCamera(center - lastPanCenter);
                float pinchDistance = Vector2.Distance(a.position, b.position);
                float pinchDelta = pinchDistance - lastPinchDistance;
                // Pinch spread raises the camera; pinch inward lowers it.
                cameraTarget.y = Mathf.Clamp(cameraTarget.y + pinchDelta * 0.025f, -8f, 30f);
                UpdateCamera();
                lastPanCenter = center;
                lastPinchDistance = pinchDistance;
            }
            return;
        }

        wasPanning = false;
        if (Input.touchCount == 1) {
            Touch touch = Input.GetTouch(0);
            HandleRotate(touch.position, touch.phase == TouchPhase.Began,
                touch.phase == TouchPhase.Moved);
            return;
        }

        float scroll = Input.mouseScrollDelta.y;
        if (Mathf.Abs(scroll) > 0.001f) {
            cameraDistance = Mathf.Clamp(cameraDistance - scroll * 0.8f, 3f, 30f);
            UpdateCamera();
        }

        if (Input.GetMouseButtonDown(1)) lastPointer = Input.mousePosition;
        if (Input.GetMouseButton(1)) {
            Vector2 position = Input.mousePosition;
            PanCamera(position - lastPointer);
            lastPointer = position;
        } else {
            HandleRotate(Input.mousePosition, Input.GetMouseButtonDown(0),
                Input.GetMouseButton(0));
        }
    }

    void HandleRotate(Vector2 position, bool down, bool held)
    {
        if (down) lastPointer = position;
        if (held) {
            Vector2 delta = position - lastPointer;
            cameraYaw += delta.x * 0.35f;
            cameraPitch = Mathf.Clamp(cameraPitch - delta.y * 0.25f, 15f, 80f);
            UpdateCamera();
            lastPointer = position;
        }
    }
}