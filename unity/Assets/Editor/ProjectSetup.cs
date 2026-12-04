using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using System;
using System.IO;

[InitializeOnLoad]
public static class ProjectSetup
{
    static ProjectSetup()
    {
        EditorApplication.delayCall += EnsureScene;
    }

    static void EnsureScene()
    {
        if (!File.Exists("Assets/Scenes/Main.unity"))
            GenerateScene();
        else
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
    }

    public static void GenerateScene()
    {
        Directory.CreateDirectory("Assets/Scenes");
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

        var root = new GameObject("GameRoot");
        root.AddComponent<GameBootstrap>();

        // Create visible scene objects in the editor/build scene, not only from Start().
        var cameraObject = new GameObject("Main Camera");
        cameraObject.tag = "MainCamera";
        var camera = cameraObject.AddComponent<Camera>();
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color(0.96f, 0.95f, 0.91f, 1f);
        camera.fieldOfView = 42f;
        camera.nearClipPlane = 0.1f;
        camera.farClipPlane = 100f;
        camera.transform.position = new Vector3(0f, 8f, -11f);
        camera.transform.LookAt(Vector3.zero);

        var ground = new GameObject("Ground");
        var mesh = new Mesh();
        mesh.name = "GroundMesh";
        mesh.vertices = new[] {
            new Vector3(-10f, 0f, -10f), new Vector3(-10f, 0f, 10f),
            new Vector3(10f, 0f, 10f), new Vector3(10f, 0f, -10f)
        };
        mesh.triangles = new[] { 0, 1, 2, 0, 2, 3 };
        mesh.uv = new[] {
            new Vector2(0f, 0f), new Vector2(0f, 1f),
            new Vector2(1f, 1f), new Vector2(1f, 0f)
        };
        mesh.RecalculateNormals();
        mesh.RecalculateBounds();
        const string meshPath = "Assets/GroundMesh.asset";
        if (File.Exists(meshPath)) AssetDatabase.DeleteAsset(meshPath);
        AssetDatabase.CreateAsset(mesh, meshPath);
        ground.AddComponent<MeshFilter>().sharedMesh = mesh;
        var meshRenderer = ground.AddComponent<MeshRenderer>();

        var shader = Shader.Find("Universal Render Pipeline/Unlit");
        if (shader == null) shader = Shader.Find("Unlit/Color");
        if (shader == null) shader = Shader.Find("Standard");
        if (shader == null) throw new Exception("No supported ground shader was found.");
        const string materialPath = "Assets/GroundMaterial.mat";
        if (File.Exists(materialPath)) AssetDatabase.DeleteAsset(materialPath);
        var material = new Material(shader);
        material.color = new Color(0.72f, 0.72f, 0.72f, 1f);
        AssetDatabase.CreateAsset(material, materialPath);
        meshRenderer.sharedMaterial = material;

        var lightObject = new GameObject("Directional Light");
        lightObject.transform.rotation = Quaternion.Euler(50f, -30f, 0f);
        var light = lightObject.AddComponent<Light>();
        light.type = LightType.Directional;
        light.intensity = 1.25f;

        EditorSceneManager.SaveScene(scene, "Assets/Scenes/Main.unity");
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
        AssetDatabase.SaveAssets();
        Debug.Log("Generated static 3D scene: camera, ground, light, and GameBootstrap.");
    }

    public static void BuildWebGL()
    {
        const string scenePath = "Assets/Scenes/Main.unity";
        // Rebuild the scene every time so the WebGL build cannot use a stale/empty scene.
        GenerateScene();
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(scenePath, true) };
        EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL);
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.decompressionFallback = false;

        const string outputPath = "../build/WebGL/ColorBlock3D";
        Directory.CreateDirectory(outputPath);
        var report = BuildPipeline.BuildPlayer(
            new[] { scenePath },
            outputPath,
            BuildTarget.WebGL,
            BuildOptions.None
        );

        if (report.summary.result != BuildResult.Succeeded)
            throw new Exception("WebGL build failed: " + report.summary.result + ", errors=" + report.summary.totalErrors);

        Debug.Log("WEBGL_BUILD_SUCCEEDED: " + report.summary.totalSize + " bytes");
    }
}
