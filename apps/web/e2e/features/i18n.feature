Feature: Internationalisation
  The site speaks English and Spanish and remembers the choice.

  @lang-en-GB
  Scenario: An English browser lands on the English site
    Given I open "/"
    Then the URL matches "/en$"
    And the page language is "en"
    And I see the exact link "Open Book I"

  @lang-en-GB
  @assessment
  Scenario: Book I experiments are in English
    Given I open "/en/gravity"
    And I look at the "force-lab" lab
    Then I see the heading "Book I. Gravity, step by step"
    When I press "ArrowRight" on the slider "Distance between their centres"
    And I pick the prediction "× 0.444"
    And I click the button "Check"
    Then the status says "You got it."
    And the status says "You have 1 of 1 prediction right."

  @lang-en-GB
  Scenario: Choosing Español keeps the path and survives a reload
    Given I open "/en/gravity"
    When I open the settings
    And I choose the option "Español"
    Then the URL matches "/es/gravity$"
    And the page language is "es"
    When I open "/"
    Then the URL matches "/es$"

  @lang-en-GB
  Scenario: Switching language keeps the launch in the explorer URL
    Given I open "/en/orbits/explorer?vx=0.4&vy=0.5"
    When I open the settings
    And I choose the option "Español"
    Then the URL matches "/es/orbits/explorer\?vx=0\.4\d*&vy=0\.5\d*$"

  @lang-en-GB
  Scenario: Book II reads in English
    Given I open "/en/orbits"
    When I click the exact text "Unstable"
    And I click the link "Goggles"
    Then I see the heading "Goggles"
    And the navigation "Breadcrumb" says "Book II"
    And I see the link "Next orbit"
    And the "divergence-verdict" area says "can’t take it"

  @lang-en-GB
  Scenario: The English explorer names the orbit in English
    Given I open "/en/orbits/explorer"
    When I click the button "Refine automatically"
    Then I see the text "It closes: you’ve found a periodic orbit." within 30 seconds
    And I see the link "Figure-eight"

  @lang-fr-FR
  Scenario: A language the site does not offer falls back to English
    Given I open "/"
    Then the URL matches "/en$"

  @lang-es-ES
  Scenario: A Spanish browser lands on the Spanish site
    Given I open "/"
    Then the URL matches "/es$"
    And the page language is "es"
    And I see the exact link "Abrir el libro I"

  Scenario: The assessment mode survives a reload
    Given I open "/orbits/figure-eight"
    When I open the settings
    And I switch the setting "Predecir antes de ver"
    And I reload the page
    And I open the settings
    Then the setting "Predecir antes de ver" is on
