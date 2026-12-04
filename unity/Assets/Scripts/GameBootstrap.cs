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
    const int BoardColumns = 6;
    const int BoardRows = 4;
    const float CellSize = 1f;

    void Start()
    {
        Application.targetFrameRate = 60;
        if (GameObject.Find("Ground") == null) BuildGround();
        if (GameObject.Find("Directional Light") == null) SetupLight();
        FitGround();
        BuildBoard();
        cameraYaw = 35f;
        cameraPitch = 45f;
        SetupCamera();
        FrameBoard();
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

    void FitGround() {
        var ground = GameObject.Find("Ground");
        if (ground != null) ground.transform.localScale = new Vector3(0.4f, 1f, 0.3f);
    }

    Material MakeMaterial(string name, Color color) {
        var shader = Shader.Find("Unlit/Color");
        if (shader == null) shader = Shader.Find("Universal Render Pipeline/Unlit");
        if (shader == null) shader = Shader.Find("Standard");
        var material = new Material(shader); material.name = name; material.color = color; return material;
    }

    GameObject MakeBlock(string name, Vector3 position, Vector3 scale, Material material) {
        var block = GameObject.CreatePrimitive(PrimitiveType.Cube); block.name = name;
        block.transform.position = position; block.transform.localScale = scale;
        block.GetComponent<Renderer>().sharedMaterial = material; return block;
    }

    void BuildBoard() {
        if (GameObject.Find("BoardRoot") != null) return;
        var root = new GameObject("BoardRoot");
        var lightTile = MakeMaterial("Tile Light", new Color(0.91f, 0.89f, 0.82f, 1f));
        var darkTile = MakeMaterial("Tile Alternate", new Color(0.78f, 0.80f, 0.77f, 1f));
        var wallMat = MakeMaterial("Board Wall", new Color(0.27f, 0.30f, 0.31f, 1f));
        var baseMat = MakeMaterial("Board Base", new Color(0.43f, 0.45f, 0.43f, 1f));
        MakeBlock("Board Base", new Vector3(0f, 0.045f, 0f), new Vector3(BoardColumns * CellSize + 0.18f, 0.09f, BoardRows * CellSize + 0.18f), baseMat).transform.SetParent(root.transform, true);
        for (int row = 0; row < BoardRows; row++) for (int col = 0; col < BoardColumns; col++) {
            float x = (col - (BoardColumns - 1) * 0.5f) * CellSize;
            float z = ((BoardRows - 1) * 0.5f - row) * CellSize;
            var tile = MakeBlock("Cell " + (row + 1) + "-" + (col + 1), new Vector3(x, 0.115f, z), new Vector3(CellSize * 0.96f, 0.05f, CellSize * 0.96f), ((row + col) % 2 == 0) ? lightTile : darkTile);
            tile.transform.SetParent(root.transform, true);
        }
        float w = BoardColumns * CellSize + 0.24f, d = BoardRows * CellSize + 0.24f;
        float h = 0.62f, t = 0.18f, y = 0.09f + h * 0.5f;
        MakeBlock("North Wall", new Vector3(0f, y, d * 0.5f), new Vector3(w, h, t), wallMat).transform.SetParent(root.transform, true);
        MakeBlock("South Wall", new Vector3(0f, y, -d * 0.5f), new Vector3(w, h, t), wallMat).transform.SetParent(root.transform, true);
        MakeBlock("West Wall", new Vector3(-w * 0.5f, y, 0f), new Vector3(t, h, d), wallMat).transform.SetParent(root.transform, true);
        MakeBlock("East Wall", new Vector3(w * 0.5f, y, 0f), new Vector3(t, h, d), wallMat).transform.SetParent(root.transform, true);
    }

    void FrameBoard() {
        if (cam == null) return;
        float aspect = Mathf.Max(0.35f, (float)Screen.width / Mathf.Max(1, Screen.height));
        float halfV = cam.fieldOfView * 0.5f * Mathf.Deg2Rad;
        float halfH = Mathf.Atan(Mathf.Tan(halfV) * aspect);
        float yaw = cameraYaw * Mathf.Deg2Rad, pitch = cameraPitch * Mathf.Deg2Rad;
        float w = BoardColumns * CellSize + 0.45f, d = BoardRows * CellSize + 0.45f;
        float sw = Mathf.Abs(Mathf.Cos(yaw)) * w + Mathf.Abs(Mathf.Sin(yaw)) * d;
        float sh = Mathf.Sin(pitch) * (Mathf.Abs(Mathf.Sin(yaw)) * w + Mathf.Abs(Mathf.Cos(yaw)) * d) + Mathf.Cos(pitch) * 0.9f;
        float byW = sw / (2f * Mathf.Tan(halfH)), byH = sh / (2f * Mathf.Tan(halfV));
        cameraDistance = Mathf.Clamp(Mathf.Max(byW, byH) * 1.18f, 6f, 32f);
        UpdateCamera();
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