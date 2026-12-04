using System;
using System.Runtime.InteropServices;
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
#if UNITY_WEBGL && !UNITY_EDITOR
    [DllImport("__Internal")]
    private static extern void UnityRuntimeDiag(string message);
#endif

    Camera cam;
    Vector2 lastPointer;
    float cameraYaw = 35f;
    float cameraPitch = 48f;
    float cameraDistance = 11f;
    int diagnosticFrameCount;

    static void Report(string message)
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        UnityRuntimeDiag(message);
#endif
    }

    void Start()
    {
        Application.logMessageReceived += OnUnityLog;
        Report("C# Start entered");
        Application.targetFrameRate = 60;
        BuildGround();
        SetupCamera();
        SetupLight();
        Report("Scene setup complete; camera=" + (cam != null ? cam.name : "NULL")
            + ", cameraEnabled=" + (cam != null && cam.enabled)
            + ", ground=" + (GameObject.Find("Ground") != null)
            + ", screen=" + Screen.width + "x" + Screen.height);
    }

    void OnUnityLog(string condition, string stackTrace, LogType type)
    {
        if (type == LogType.Error || type == LogType.Exception || type == LogType.Assert)
            Report("C# " + type + ": " + condition + (string.IsNullOrEmpty(stackTrace) ? "" : "\n" + stackTrace));
    }

    void BuildGround()
    {
        // Build a simple visible plane without CreatePrimitive: CreatePrimitive
        // implicitly adds MeshCollider, which is unavailable in this runtime.
        var ground = new GameObject("Ground");
        ground.transform.position = Vector3.zero;

        var mesh = new Mesh();
        mesh.name = "GroundMesh";
        mesh.vertices = new Vector3[]
        {
            new Vector3(-10f, 0f, -10f),
            new Vector3(-10f, 0f,  10f),
            new Vector3( 10f, 0f,  10f),
            new Vector3( 10f, 0f, -10f)
        };
        mesh.triangles = new int[] { 0, 1, 2, 0, 2, 3 };
        mesh.uv = new Vector2[]
        {
            new Vector2(0f, 0f), new Vector2(0f, 1f),
            new Vector2(1f, 1f), new Vector2(1f, 0f)
        };
        mesh.RecalculateNormals();
        mesh.RecalculateBounds();

        var filter = ground.AddComponent<MeshFilter>();
        filter.sharedMesh = mesh;
        var renderer = ground.AddComponent<MeshRenderer>();
        var shader = Shader.Find("Universal Render Pipeline/Lit");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        if (shader != null)
        {
            var material = new Material(shader);
            material.color = new Color(0.72f, 0.72f, 0.72f);
            renderer.sharedMaterial = material;
        }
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
        diagnosticFrameCount++;
        if (diagnosticFrameCount == 120)
        {
            Report("C# Update running; camera=" + (cam != null && cam.enabled)
                + ", ground=" + (GameObject.Find("Ground") != null));
            diagnosticFrameCount = 0;
        }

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
