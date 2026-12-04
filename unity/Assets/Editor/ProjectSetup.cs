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
        if (!File.Exists("Assets/Scenes/Main.unity")) GenerateScene();
        else EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
    }

    public static void GenerateScene()
    {
        Directory.CreateDirectory("Assets/Scenes");
        var boardPrefab = BoardAssetBuilder.BuildOrUpdatePrefab();
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

        // Runtime controller is part of the generated scene, not an editor-only object.
        var gameRoot = new GameObject("GameRoot");
        gameRoot.AddComponent<GameBootstrap>();

        var cameraObject = new GameObject("Main Camera");
        cameraObject.tag = "MainCamera";
        var camera = cameraObject.AddComponent<Camera>();
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color(0.76f, 0.88f, 1.0f, 1f);
        camera.fieldOfView = 42f;
        camera.nearClipPlane = 0.1f;
        camera.farClipPlane = 100f;
        // Fixed portrait framing: board occupies about 85% of the phone screen width.
        // Keep the same viewing angle while moving the camera slightly farther back and higher.
        camera.transform.position = new Vector3(0f, 5.9f, -23.5f);
        camera.transform.LookAt(new Vector3(0f, 0f, 0f));

        if (boardPrefab == null) throw new Exception("Board prefab was not generated.");
        PrefabUtility.InstantiatePrefab(boardPrefab, scene);

        var lightObject = new GameObject("Directional Light");
        // Keep the main light at the same height as the fixed camera.
        lightObject.transform.position = new Vector3(0f, camera.transform.position.y, 0f);
        lightObject.transform.rotation = Quaternion.Euler(48f, -28f, 0f);
        var light = lightObject.AddComponent<Light>();
        light.type = LightType.Directional;
        light.intensity = 1.18f;
        light.shadows = LightShadows.Soft;
        light.shadowStrength = 0.78f;
        light.shadowBias = 0.035f;
        light.shadowNormalBias = 0.28f;
        light.shadowResolution = UnityEngine.Rendering.LightShadowResolution.High;
        QualitySettings.shadowDistance = 35f;
        QualitySettings.shadowCascades = 2;

        // Soft three-point ambient fill: retain visible form while keeping shaded faces readable.
        RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(0.72f, 0.80f, 0.92f, 1f);
        RenderSettings.ambientEquatorColor = new Color(0.48f, 0.55f, 0.68f, 1f);
        RenderSettings.ambientGroundColor = new Color(0.25f, 0.30f, 0.40f, 1f);
        RenderSettings.ambientIntensity = 1.05f;

        EditorSceneManager.SaveScene(scene, "Assets/Scenes/Main.unity");
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene("Assets/Scenes/Main.unity", true) };
        AssetDatabase.SaveAssets();
        Debug.Log("Generated fixed portrait board scene: no ground, fixed camera, saved board prefab.");
    }

    public static void BuildWebGL()
    {
        const string scenePath = "Assets/Scenes/Main.unity";
        GenerateScene();
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(scenePath, true) };
        EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.WebGL, BuildTarget.WebGL);
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.decompressionFallback = false;
        PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;

        const string outputPath = "../build/WebGL/ColorBlock3D";
        Directory.CreateDirectory(outputPath);
        var report = BuildPipeline.BuildPlayer(new[] { scenePath }, outputPath, BuildTarget.WebGL, BuildOptions.None);
        if (report.summary.result != BuildResult.Succeeded)
            throw new Exception("WebGL build failed: " + report.summary.result + ", errors=" + report.summary.totalErrors);
        Debug.Log("WEBGL_BUILD_SUCCEEDED: " + report.summary.totalSize + " bytes");
    }
}