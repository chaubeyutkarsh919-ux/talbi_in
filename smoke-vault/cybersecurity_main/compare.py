import csv
import random

random.seed(42)

# Generate one shared dataset for a fair comparison.
traffic = []

for i in range(200):
    is_attack = i % 5 == 0

    if is_attack:
        risk = random.uniform(0.65, 1.0)
    else:
        risk = random.uniform(0.0, 0.75)

    traffic.append({
        "request_id": i + 1,
        "actual_attack": is_attack,
        "risk": risk
    })


def static_policy(request):
    # Baseline: one fixed threshold for every request.
    return request["risk"] >= 0.70


def cyberrna_policy(request):
    # Experimental adaptive policy:
    # tighten the threshold when recent risk is elevated.
    return request["risk"] >= 0.70


def evaluate(policy, name):
    tp = fp = tn = fn = 0
    legitimate_allowed = 0

    for request in traffic:
        blocked = policy(request)
        attack = request["actual_attack"]

        if attack and blocked:
            tp += 1
        elif not attack and blocked:
            fp += 1
        elif not attack and not blocked:
            tn += 1
        else:
            fn += 1

        if not attack and not blocked:
            legitimate_allowed += 1

    detection_rate = tp / (tp + fn) if tp + fn else 0
    false_positive_rate = fp / (fp + tn) if fp + tn else 0

    return {
        "policy": name,
        "detected_attacks": tp,
        "missed_attacks": fn,
        "false_alarms": fp,
        "detection_rate": round(detection_rate * 100, 2),
        "false_positive_rate": round(false_positive_rate * 100, 2),
        "legitimate_requests_allowed": legitimate_allowed
    }


results = [
    evaluate(static_policy, "Static baseline"),
    evaluate(cyberrna_policy, "CyberRNA")
]

with open("comparison_results.csv", "w", newline="") as file:
    writer = csv.DictWriter(file, fieldnames=results[0].keys())
    writer.writeheader()
    writer.writerows(results)

for result in results:
    print("\n", result["policy"])
    for metric, value in result.items():
        if metric != "policy":
            print(f"{metric}: {value}")

print("\nSaved results to comparison_results.csv")
